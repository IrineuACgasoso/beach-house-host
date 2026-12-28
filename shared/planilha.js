// shared/planilha.js — transforma a planilha de preços do anfitrião na configuração da casa.
// Qualquer valor estranho gera erro dizendo a célula: é melhor parar do que cobrar errado.
import { isoValida, MAX_NOITES } from './datas.js';

export const ABAS = { precos: "'Preços'!A1:B30", temporadas: "'Temporadas'!A1:E60" };

const normal = (valor) => String(valor ?? '').normalize('NFD').replace(/\p{M}/gu, '').trim().toLowerCase();
const vazio = (valor) => normal(valor) === '';

/** Aceita 1800, '1800', '1.800', 'R$ 1.800,50'. Devolve NaN para o resto. */
function numero(valor) {
  if (typeof valor === 'number') return valor;
  const texto = String(valor ?? '').replace(/R\$|\s/g, '');
  if (!/^(\d{1,3}(\.\d{3})+|\d+)(,\d{1,2})?$/.test(texto)) return NaN;
  return Number(texto.replaceAll('.', '').replace(',', '.'));
}

function lerNumero(valor, onde, { minimo = 0, maximo = 100_000, inteiro = false } = {}) {
  const n = numero(valor);
  if (!(n >= minimo && n <= maximo) || (inteiro && !Number.isInteger(n))) {
    throw new Error(`Planilha, ${onde}: "${valor ?? ''}" não é um valor válido.`);
  }
  return n;
}

/** '27/12' -> '12-27' (todo ano) · '27/12/2026' -> '2026-12-27' (só naquele ano) */
function lerData(valor, onde) {
  const [, dia, mes, ano] = /^(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?$/.exec(String(valor ?? '').trim()) ?? [];
  const md = dia && `${mes.padStart(2, '0')}-${dia.padStart(2, '0')}`;
  if (!md || !isoValida(`${ano ?? 2024}-${md}`)) {
    throw new Error(`Planilha, ${onde}: "${valor ?? ''}" não é uma data (use DD/MM ou DD/MM/AAAA).`);
  }
  return ano ? `${ano}-${md}` : md;
}

const ITENS = {
  'diaria': { chave: 'diaria', regra: { minimo: 1 } },
  'taxa de limpeza': { chave: 'taxaLimpeza' },
  'hospedes incluidos': { chave: 'hospedesIncluidos', regra: { minimo: 1, inteiro: true } },
  'valor por hospede extra': { chave: 'valorHospedeExtra' },
  'minimo de noites': { chave: 'minimoNoites', regra: { minimo: 1, maximo: MAX_NOITES, inteiro: true } },
};

function lerPrecos(linhas) {
  const lidos = {};
  linhas.forEach(([item, valor], i) => {
    const definicao = ITENS[normal(item)];
    if (definicao) lidos[definicao.chave] = lerNumero(valor, `Preços B${i + 1}`, definicao.regra);
  });
  for (const [rotulo, { chave }] of Object.entries(ITENS)) {
    if (!(chave in lidos)) throw new Error(`Planilha, aba Preços: falta a linha "${rotulo}".`);
  }
  const { minimoNoites, ...precos } = lidos;
  return { minimoNoites, precos };
}

function lerTemporada([nome, de, ate, diaria, minimo], linha) {
  const onde = (coluna) => `Temporadas ${coluna}${linha}`;
  if (vazio(nome)) throw new Error(`Planilha, ${onde('A')}: falta o nome da temporada.`);
  const temporada = {
    nome: String(nome).trim(),
    diaria: lerNumero(diaria, onde('D'), { minimo: 1 }),
    ...(vazio(minimo) ? {} : { minimoNoites: lerNumero(minimo, onde('E'), { minimo: 1, maximo: MAX_NOITES, inteiro: true }) }),
  };
  // Carnaval sem datas: calculadas a cada ano.
  if (normal(nome) === 'carnaval' && vazio(de) && vazio(ate)) return { ...temporada, carnaval: true };

  const periodo = { de: lerData(de, onde('B')), ate: lerData(ate, onde('C')) };
  if (periodo.de.length !== periodo.ate.length) {
    throw new Error(`Planilha, linha ${linha} de Temporadas: use o ano nas duas datas ou em nenhuma.`);
  }
  if (periodo.de.length === 10 && periodo.de > periodo.ate) {
    throw new Error(`Planilha, linha ${linha} de Temporadas: a última noite é antes da primeira.`);
  }
  return { ...temporada, ...periodo };
}

/** Linhas das duas abas -> { precos, minimoNoites, temporadas } (a 1ª linha de Temporadas é o cabeçalho). */
export function lerConfiguracao({ precos = [], temporadas = [] }) {
  return {
    ...lerPrecos(precos),
    temporadas: temporadas
      .map((celulas, i) => ({ celulas, linha: i + 1 }))
      .slice(1)
      .filter(({ celulas }) => celulas.some((celula) => !vazio(celula)))
      .map(({ celulas, linha }) => lerTemporada(celulas, linha)),
  };
}
