// shared/precos.js
// Temporadas, preços, mínimo de noites e hóspedes — calculados do mesmo jeito no site e na API.
// Os valores vêm de shared/casa.js; toda função aceita uma `casa` alternativa (usado nos testes).
import { CASA } from './casa.js';
import { somarDias, contarNoites } from './datas.js';
import { textosComuns } from './textos.js';

const doisDigitos = (n) => String(n).padStart(2, '0');

/** Domingo de Páscoa (algoritmo de Meeus/Jones/Butcher) como 'AAAA-MM-DD'. */
export function pascoa(ano) {
  const a = ano % 19;
  const b = Math.floor(ano / 100);
  const c = ano % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mes = Math.floor((h + l - 7 * m + 114) / 31);
  const dia = ((h + l - 7 * m + 114) % 31) + 1;
  return `${ano}-${doisDigitos(mes)}-${doisDigitos(dia)}`;
}

/** Noites de Carnaval do ano: de sexta a terça-feira de Carnaval (47 dias antes da Páscoa). */
export function noitesDeCarnaval(ano) {
  const terca = somarDias(pascoa(ano), -47);
  return { de: somarDias(terca, -4), ate: terca };
}

function temporadaContem(temporada, noite) {
  if (temporada.carnaval) {
    const { de, ate } = noitesDeCarnaval(Number(noite.slice(0, 4)));
    return noite >= de && noite <= ate;
  }
  const { de, ate } = temporada;
  if (!de || !ate) return false;
  // Datas completas: período único
  if (de.length === 10) return noite >= de && noite <= ate;
  // 'MM-DD': repete todo ano, podendo virar o ano
  const md = noite.slice(5);
  return de <= ate ? md >= de && md <= ate : md >= de || md <= ate;
}

/** Temporada que vale para a NOITE informada (ou null = preço padrão). */
export function temporadaDaNoite(noite, casa = CASA) {
  return casa.temporadas.find((t) => temporadaContem(t, noite)) ?? null;
}

/** Preço da noite que começa no dia informado. */
export function precoDaNoite(noite, casa = CASA) {
  const temporada = temporadaDaNoite(noite, casa);
  return { valor: temporada?.diaria ?? casa.precos.diaria, temporada: temporada?.nome ?? null };
}

/** Mínimo de noites exigido pela noite informada. */
export function minimoDaNoite(noite, casa = CASA) {
  return temporadaDaNoite(noite, casa)?.minimoNoites ?? casa.minimoNoites;
}

/**
 * Mínimo de noites de uma estadia: o MAIOR mínimo entre as noites que ela ocupa.
 * Sem check-out, considera só a noite do check-in.
 */
export function minimoNoitesPara(inicioIso, fimIso, casa = CASA) {
  if (!fimIso || fimIso <= inicioIso) return minimoDaNoite(inicioIso, casa);
  let minimo = 1;
  for (let noite = inicioIso; noite < fimIso; noite = somarDias(noite, 1)) {
    minimo = Math.max(minimo, minimoDaNoite(noite, casa));
  }
  return minimo;
}

/** Menor diária possível (para o "a partir de R$ X / noite"). */
export function diariaAPartirDe(casa = CASA) {
  return Math.min(casa.precos.diaria, ...casa.temporadas.map((t) => t.diaria ?? Infinity));
}

/** Converte e valida a escolha de hóspedes. Devolve os números normalizados e um erro (ou null). */
export function validarHospedes(hospedes, casa = CASA, idioma) {
  const mensagens = textosComuns(idioma).validacao;
  const inteiro = (valor) => (Number.isInteger(valor) ? valor : NaN);
  const adultos = inteiro(hospedes?.adultos);
  const criancas = inteiro(hospedes?.criancas ?? 0);
  const bebes = inteiro(hospedes?.bebes ?? 0);
  const normalizados = { adultos, criancas, bebes };
  const { maxHospedes, maxBebes } = casa.capacidade;

  if ([adultos, criancas, bebes].some(Number.isNaN) || criancas < 0 || bebes < 0) {
    return { hospedes: normalizados, erro: mensagens.hospedes };
  }
  if (adultos < 1) return { hospedes: normalizados, erro: mensagens.adulto };
  if (adultos + criancas > maxHospedes) {
    return { hospedes: normalizados, erro: mensagens.capacidade(maxHospedes) };
  }
  if (bebes > maxBebes) {
    return { hospedes: normalizados, erro: mensagens.bebes(maxBebes) };
  }
  return { hospedes: normalizados, erro: null };
}

/** "2 adultos, 1 criança, 1 bebê" */
export function descreverHospedes({ adultos = 0, criancas = 0, bebes = 0 } = {}, idioma) {
  const t = textosComuns(idioma);
  return [
    t.adultos(adultos),
    criancas > 0 && t.criancas(criancas),
    bebes > 0 && t.bebes(bebes),
  ]
    .filter(Boolean)
    .join(', ');
}

/** 1800 -> "R$ 1.800" (sem centavos quando o valor é inteiro); em inglês, "R$1,800". */
export function formatarMoeda(valor, idioma) {
  return new Intl.NumberFormat(idioma === 'en' ? 'en-US' : 'pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: Number.isInteger(valor) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(valor);
}

/**
 * Orçamento completo da estadia. Check-out exclusivo: cada noite é cobrada pelo dia em que começa.
 * @returns {{
 *   noites: number,
 *   linhas: { temporada: string|null, valorNoite: number, noites: number, total: number }[],
 *   subtotalDiarias: number, mediaPorNoite: number,
 *   hospedesExtras: number, taxaHospedesExtras: number,
 *   taxaLimpeza: number, total: number, minimoNoites: number
 * }}
 */
export function calcularOrcamento({ dataInicio, dataFim, hospedes }, casa = CASA) {
  const noites = contarNoites(dataInicio, dataFim);
  const linhasPorChave = new Map();
  let subtotalDiarias = 0;

  for (let noite = dataInicio; noite < dataFim; noite = somarDias(noite, 1)) {
    const { valor, temporada } = precoDaNoite(noite, casa);
    const chave = `${temporada}|${valor}`;
    const linha = linhasPorChave.get(chave) ?? { temporada, valorNoite: valor, noites: 0, total: 0 };
    linha.noites += 1;
    linha.total += valor;
    linhasPorChave.set(chave, linha);
    subtotalDiarias += valor;
  }

  const pagantes = (hospedes?.adultos ?? 1) + (hospedes?.criancas ?? 0);
  const hospedesExtras = Math.max(0, pagantes - casa.precos.hospedesIncluidos);
  const taxaHospedesExtras = hospedesExtras * casa.precos.valorHospedeExtra * noites;
  const taxaLimpeza = noites > 0 ? casa.precos.taxaLimpeza : 0;

  return {
    noites,
    linhas: [...linhasPorChave.values()],
    subtotalDiarias,
    mediaPorNoite: noites > 0 ? Math.round(subtotalDiarias / noites) : 0,
    hospedesExtras,
    taxaHospedesExtras,
    taxaLimpeza,
    total: subtotalDiarias + taxaHospedesExtras + taxaLimpeza,
    minimoNoites: minimoNoitesPara(dataInicio, dataFim, casa),
  };
}
