// api/solicitacao.js
// Página do anfitrião para confirmar ou recusar um pedido (link assinado enviado por e-mail).
//
// GET  só MOSTRA o pedido. Programas de e-mail e antivírus abrem links sozinhos: se o GET já agisse,
//      uma reserva poderia ser confirmada ou apagada sem ninguém clicar.
// POST executa a ação — e apenas se o pedido ainda estiver pendente.
import { obterEvento, atualizarEvento, apagarEvento } from './_lib/google.js';
import { assinaturaValida } from './_lib/links.js';
import { enviarEmail, podeEscreverAoHospede } from './_lib/email.js';
import { gerarEmailHospede } from './_lib/emailHospede.js';
import { escaparHtml, VERDE, AREIA } from './_lib/templateEmail.js';
import { isoParaBrasileiro } from '../shared/datas.js';
import { formatarData, normalizarIdioma } from '../shared/idiomas.js';
import { descreverHospedes, formatarMoeda } from '../shared/precos.js';
import { numeroComPais } from '../shared/telefone.js';

const COR_CONFIRMADA = '10'; // "Basil" (verde) no Google Agenda

function responder(res, status, titulo, conteudo) {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('X-Robots-Tag', 'noindex');
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'"
  );
  return res.status(status).send(`<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${titulo} · Casa 210</title>
<style>
  body { margin: 0; padding: 24px 16px; background: #fff2e4; color: #334155; font: 16px/1.6 system-ui, sans-serif; }
  main { max-width: 480px; margin: 0 auto; padding: 28px; background: #fff; border-radius: 24px; }
  small { color: #9A7346; font-weight: 600; }
  h1 { margin: 4px 0 16px; color: ${VERDE}; font-size: 24px; line-height: 1.25; }
  dl { margin: 0 0 24px; } dt { font-size: 13px; color: #64748b; } dd { margin: 0 0 10px; font-weight: 600; }
  button, .botao { display: block; box-sizing: border-box; width: 100%; margin-top: 10px; padding: 14px; border: 0;
    border-radius: 14px; font: inherit; font-weight: 600; text-align: center; text-decoration: none; cursor: pointer; }
  .principal { background: ${VERDE}; color: #fff; }
  .recusar { background: #fff; color: #b91c1c; box-shadow: inset 0 0 0 1px #fecaca; }
  :focus-visible { outline: 3px solid ${AREIA}; outline-offset: 2px; }
</style>
</head>
<body><main><small>Casa 210 · Reservas</small><h1>${titulo}</h1>${conteudo}</main></body>
</html>`);
}

function lerParametros(req) {
  if (req.method === 'GET') return req.query ?? {};
  if (typeof req.body === 'string') return Object.fromEntries(new URLSearchParams(req.body));
  return req.body ?? {};
}

// Mensagens prontas para o WhatsApp, no idioma em que o hóspede usou o site.
const MENSAGENS = {
  pt: {
    confirmar: (nome, de, ate) => `Olá, ${nome}! Sua reserva na Casa 210 de ${de} a ${ate} está confirmada. 🎉`,
    recusar: (nome, de, ate) => `Olá, ${nome}! Infelizmente não conseguimos confirmar a Casa 210 de ${de} a ${ate}. Quer tentar outras datas?`,
  },
  en: {
    confirmar: (nome, de, ate) => `Hi, ${nome}! Your booking at Casa 210 from ${de} to ${ate} is confirmed. 🎉`,
    recusar: (nome, de, ate) => `Hi, ${nome}! Unfortunately we can't confirm Casa 210 from ${de} to ${ate}. Would you like to try other dates?`,
  },
  es: {
    confirmar: (nome, de, ate) => `¡Hola, ${nome}! Tu reserva en Casa 210 del ${de} al ${ate} está confirmada. 🎉`,
    recusar: (nome, de, ate) => `¡Hola, ${nome}! Lamentablemente no podemos confirmar Casa 210 del ${de} al ${ate}. ¿Quieres probar otras fechas?`,
  },
};
const mensagem = (tipo, p) =>
  MENSAGENS[p.idioma][tipo](p.nome, formatarData(p.dataInicio, p.idioma), formatarData(p.dataFim, p.idioma));

const naoExisteMais = (erro) => [404, 410].includes(Number(erro?.status ?? erro?.code));

/** Dados do pedido guardados no evento, ou null se ele já foi apagado. */
async function buscarPedido(id) {
  let evento;
  try {
    evento = await obterEvento(id);
  } catch (erro) {
    if (naoExisteMais(erro)) return null;
    throw erro;
  }
  if (!evento || evento.status === 'cancelled') return null;
  const dados = evento.extendedProperties?.private ?? {};
  return {
    nome: dados.nome || 'Hóspede',
    telefone: dados.telefone || '',
    email: dados.email || '',
    hospedesTexto: dados.hospedes || '',
    totalTexto: dados.total || '',
    idioma: normalizarIdioma(dados.idioma),
    grupo: dados.grupo ? JSON.parse(dados.grupo) : null,
    valorTotal: Number(dados.valorTotal) || null,
    dataInicio: evento.start?.date,
    dataFim: evento.end?.date,
    // Se o anfitrião já renomeou o evento à mão, a decisão é dele: os botões não mexem mais nele.
    pendente: dados.situacao === 'pendente' && Boolean(evento.summary?.startsWith('⏳')),
  };
}

const periodo = (p) => `${isoParaBrasileiro(p.dataInicio)} a ${isoParaBrasileiro(p.dataFim)}`;

const resumo = (p) => `<dl>
  <dt>Hóspede</dt><dd>${escaparHtml(p.nome)}</dd>
  <dt>Período</dt><dd>${periodo(p)}</dd>
  <dt>Pessoas</dt><dd>${escaparHtml(p.hospedesTexto || '—')}</dd>
  <dt>Total estimado</dt><dd>${escaparHtml(p.totalTexto || '—')}</dd>
  <dt>Contato</dt><dd>${escaparHtml(p.telefone)}<br>${escaparHtml(p.email)}</dd>
</dl>`;

function botaoWhatsApp(p, mensagem) {
  const numero = numeroComPais(p.telefone);
  if (!numero) return '';
  const url = `https://wa.me/${numero}?text=${encodeURIComponent(mensagem)}`;
  return `<a class="botao principal" href="${escaparHtml(url)}">Avisar no WhatsApp</a>`;
}

/** Avisa o hóspede por e-mail, se houver domínio configurado. Falha aqui não desfaz a decisão. */
async function avisarPorEmail(tipo, pedido) {
  if (!podeEscreverAoHospede() || !pedido.email) return false;
  try {
    const { assunto, html } = gerarEmailHospede(tipo, {
      ...pedido,
      hospedesTexto: pedido.grupo ? descreverHospedes(pedido.grupo, pedido.idioma) : pedido.hospedesTexto,
      totalTexto: pedido.valorTotal ? formatarMoeda(pedido.valorTotal, pedido.idioma) : pedido.totalTexto,
    });
    await enviarEmail({ para: pedido.email, assunto, html, responderPara: process.env.RESEND_REPLY_TO });
    return true;
  } catch (erro) {
    console.error('⚠️ Decisão salva, mas o e-mail ao hóspede falhou:', erro.message);
    return false;
  }
}

const textoEmail = (enviado) =>
  enviado ? '<p>O hóspede foi avisado por e-mail.</p>' : '<p>O hóspede <strong>ainda não foi avisado</strong>: mande uma mensagem.</p>';

export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    return responder(res, 405, 'Método não permitido', '');
  }

  const { id, t, acao } = lerParametros(req);
  if (!assinaturaValida(id, t)) {
    return responder(res, 403, 'Link inválido', '<p>Abra o link direto do e-mail da solicitação.</p>');
  }

  try {
    const pedido = await buscarPedido(id);
    if (!pedido) {
      return responder(res, 404, 'Pedido não encontrado', '<p>Ele já foi recusado ou apagado da agenda. As datas estão livres.</p>');
    }
    if (!pedido.pendente) {
      return responder(res, 200, 'Pedido já resolvido', `${resumo(pedido)}<p>Para mudar algo, edite o evento no Google Agenda.</p>`);
    }

    if (req.method === 'POST' && acao === 'confirmar') {
      await atualizarEvento(id, {
        summary: `✅ Reserva: ${pedido.nome}`,
        colorId: COR_CONFIRMADA,
        extendedProperties: { private: { situacao: 'confirmada' } },
      });
      const enviado = await avisarPorEmail('confirmado', pedido);
      return responder(res, 200, 'Reserva confirmada ✅', `${resumo(pedido)}${textoEmail(enviado)}${botaoWhatsApp(
        pedido,
        mensagem('confirmar', pedido)
      )}`);
    }

    if (req.method === 'POST' && acao === 'recusar') {
      await apagarEvento(id);
      const enviado = await avisarPorEmail('recusado', pedido);
      return responder(res, 200, 'Pedido recusado', `<p>O evento foi apagado e as datas de ${periodo(pedido)} estão livres de novo.</p>${textoEmail(enviado)}${botaoWhatsApp(
        pedido,
        mensagem('recusar', pedido)
      )}`);
    }

    if (req.method === 'POST') return responder(res, 400, 'Ação inválida', '');

    return responder(res, 200, 'Pedido de reserva', `${resumo(pedido)}
<form method="post" action="/api/solicitacao">
  <input type="hidden" name="id" value="${escaparHtml(id)}">
  <input type="hidden" name="t" value="${escaparHtml(t)}">
  <button class="principal" name="acao" value="confirmar">Confirmar reserva</button>
  <button class="recusar" name="acao" value="recusar">Recusar e liberar as datas</button>
</form>`);
  } catch (erro) {
    console.error('❌ Erro na decisão do pedido:', erro.message);
    return responder(res, 502, 'Não deu certo agora', '<p>Não conseguimos falar com o Google Agenda. Abra o link de novo em instantes.</p>');
  }
}
