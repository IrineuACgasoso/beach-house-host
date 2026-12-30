// api/admin.js — painel da casa (/admin/). Tudo aqui, menos entrar e sair, exige a sessão.
// GET  → { hoje, limite, itens }: reservas, pedidos e bloqueios de hoje em diante
// POST { acao: 'entrar', senha } | { acao: 'sair' }
//      { acao: 'bloquear', de, ate, motivo? }  de/ate: primeira e última NOITE indisponível
//      { acao: 'desbloquear', id }             só apaga bloqueios criados pelo painel
import { apagarEvento, credenciaisGooglePresentes, inserirEvento, listarAgenda, listarEventos } from './_lib/google.js';
import { linkDecisao } from './_lib/links.js';
import { ipDaRequisicao, passouDoLimite } from './_lib/limite.js';
import { buscarEvento, pedidoDoEvento } from './_lib/pedido.js';
import { cookieDeEntrada, cookieDeSaida, painelConfigurado, senhaCorreta, sessaoValida } from './_lib/sessao.js';
import { eventosParaDatasOcupadas, hojeIso, intervaloConflita, isoValida, JANELA_RESERVA_DIAS, somarDias } from '../shared/datas.js';
import { numeroComPais } from '../shared/telefone.js';

const COR_BLOQUEIO = '8'; // "Graphite" (cinza) no Google Agenda
const TIPO_BLOQUEIO = 'bloqueio';
const MAX_MOTIVO = 100;

const ehBloqueio = (evento) => evento?.extendedProperties?.private?.tipo === TIPO_BLOQUEIO;

/** Primeira noite e dia de saída, com as mesmas regras do calendário do site. */
function periodoDoEvento(evento) {
  const noites = eventosParaDatasOcupadas([evento]);
  return noites.length ? { dataInicio: noites[0], dataFim: somarDias(noites.at(-1), 1) } : null;
}

function paraItem(evento) {
  const periodo = periodoDoEvento(evento);
  if (!periodo) return null; // cancelado ou marcado como "Disponível": não ocupa a casa
  const base = { id: evento.id, ...periodo };
  if (ehBloqueio(evento)) return { ...base, tipo: 'bloqueio', titulo: evento.extendedProperties.private.motivo || '' };

  const pedido = pedidoDoEvento(evento);
  if (!pedido.doSite) return { ...base, tipo: 'manual', titulo: evento.summary || 'Sem título' };
  // Resolvido sem o botão "confirmar": o anfitrião renomeou o evento à mão, e vale o título que ele deu.
  const situacao = pedido.situacao === 'resolvido' && !pedido.confirmada ? 'manual' : pedido.confirmada ? 'confirmada' : pedido.situacao;
  return {
    ...base,
    tipo: situacao,
    titulo: situacao === 'manual' ? evento.summary || pedido.nome : pedido.nome,
    hospedes: pedido.hospedesTexto,
    total: pedido.totalTexto,
    telefone: pedido.telefone,
    whatsapp: numeroComPais(pedido.telefone),
    email: pedido.email,
    sinalPago: pedido.sinal?.pago ? pedido.sinal.valor : null,
    linkDecisao: situacao === 'pendente' || situacao === 'aguardando_sinal' ? linkDecisao(evento.id) : null,
  };
}

async function listar(res) {
  const hoje = hojeIso();
  const limite = somarDias(hoje, JANELA_RESERVA_DIAS);
  // Desde ontem, para incluir quem sai hoje.
  const eventos = await listarAgenda({ inicioIso: somarDias(hoje, -1), fimIso: limite });
  const itens = eventos
    .map(paraItem)
    .filter((item) => item && item.dataFim >= hoje)
    .sort((a, b) => a.dataInicio.localeCompare(b.dataInicio));
  return res.status(200).json({ hoje, limite, itens });
}

async function bloquear(res, { de, ate, motivo }) {
  const hoje = hojeIso();
  if (!isoValida(de) || !isoValida(ate) || ate < de || de < hoje || ate > somarDias(hoje, JANELA_RESERVA_DIAS)) {
    return res.status(400).json({ erro: 'Confira as datas: elas precisam ser de hoje em diante, e a última não pode vir antes da primeira.' });
  }
  const fim = somarDias(ate, 1); // o Google usa fim exclusivo
  const ocupadas = eventosParaDatasOcupadas(await listarEventos({ inicioIso: de, fimIso: fim }));
  if (intervaloConflita(de, fim, ocupadas)) {
    return res.status(409).json({ erro: 'Já existe uma reserva, um pedido ou um bloqueio nesse período.' });
  }
  const texto = typeof motivo === 'string' ? motivo.replace(/\s+/g, ' ').trim().slice(0, MAX_MOTIVO) : '';
  await inserirEvento({
    summary: `🚫 Bloqueado${texto ? `: ${texto}` : ''}`,
    description: 'Datas fechadas pelo painel da casa. Para liberar, use o painel ou apague este evento.',
    start: { date: de },
    end: { date: fim },
    colorId: COR_BLOQUEIO,
    extendedProperties: { private: { tipo: TIPO_BLOQUEIO, motivo: texto } },
  });
  return res.status(201).json({ ok: true });
}

async function desbloquear(res, id) {
  const evento = typeof id === 'string' && id ? await buscarEvento(id) : null;
  if (!evento) return res.status(404).json({ erro: 'Esse bloqueio não existe mais.' });
  if (!ehBloqueio(evento)) return res.status(403).json({ erro: 'Só bloqueios podem ser liberados por aqui.' });
  await apagarEvento(id);
  return res.status(200).json({ ok: true });
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET' && req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ erro: 'Método não permitido' });
  }
  if (!painelConfigurado() || !credenciaisGooglePresentes()) {
    return res.status(503).json({ erro: 'O painel ainda não foi configurado na Vercel.' });
  }

  const corpo = req.method === 'POST' && req.body && typeof req.body === 'object' ? req.body : {};

  if (corpo.acao === 'entrar') {
    const ip = ipDaRequisicao(req);
    if (ip && passouDoLimite(`admin:${ip}`)) {
      return res.status(429).json({ erro: 'Muitas tentativas. Espere 10 minutos e tente de novo.' });
    }
    if (!senhaCorreta(corpo.senha)) return res.status(401).json({ erro: 'Senha incorreta.' });
    res.setHeader('Set-Cookie', cookieDeEntrada());
    return res.status(200).json({ ok: true });
  }
  if (corpo.acao === 'sair') {
    res.setHeader('Set-Cookie', cookieDeSaida());
    return res.status(200).json({ ok: true });
  }

  if (!sessaoValida(req)) return res.status(401).json({ erro: 'Entre com a senha para continuar.' });

  try {
    if (req.method === 'GET') return await listar(res);
    if (corpo.acao === 'bloquear') return await bloquear(res, corpo);
    if (corpo.acao === 'desbloquear') return await desbloquear(res, corpo.id);
    return res.status(400).json({ erro: 'Ação inválida.' });
  } catch (erro) {
    console.error('❌ Erro no painel da casa:', erro.message);
    return res.status(502).json({ erro: 'Não conseguimos falar com o Google Agenda. Tente de novo em instantes.' });
  }
}
