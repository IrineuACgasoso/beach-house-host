// api/solicitacao.js
// Página do anfitrião para decidir sobre um pedido (link assinado enviado por e-mail):
// confirmar, recusar ou, com o Mercado Pago configurado, pedir o sinal via Pix.
//
// GET  só MOSTRA o pedido. Programas de e-mail e antivírus abrem links sozinhos: se o GET já agisse,
//      uma reserva poderia ser confirmada ou apagada sem ninguém clicar. (A única mudança possível no GET é
//      registrar um Pix que já foi pago.)
// POST executa a ação — e apenas se o pedido ainda estiver em aberto.
import { apagarEvento } from './_lib/google.js';
import { assinaturaValida, linkSinal } from './_lib/links.js';
import { cancelarCobranca, criarCobranca, mercadoPagoConfigurado } from './_lib/mercadoPago.js';
import { responderPagina as responder } from './_lib/pagina.js';
import { avisarHospede, buscarPedido, marcarAguardandoSinal, marcarConfirmada, sincronizarSinal } from './_lib/pedido.js';
import { escaparHtml } from './_lib/templateEmail.js';
import { CASA } from '../shared/casa.js';
import { isoParaBrasileiro } from '../shared/datas.js';
import { formatarData, formatarPrazo } from '../shared/idiomas.js';
import { formatarMoeda } from '../shared/precos.js';
import { numeroComPais } from '../shared/telefone.js';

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
    sinal: (nome, de, ate, { valor, prazo, link }) =>
      `Olá, ${nome}! Seu pedido na Casa 210 de ${de} a ${ate} foi aceito. Para confirmar, pague o sinal de ${valor} via Pix até ${prazo}: ${link}`,
  },
  en: {
    confirmar: (nome, de, ate) => `Hi, ${nome}! Your booking at Casa 210 from ${de} to ${ate} is confirmed. 🎉`,
    recusar: (nome, de, ate) => `Hi, ${nome}! Unfortunately we can't confirm Casa 210 from ${de} to ${ate}. Would you like to try other dates?`,
    sinal: (nome, de, ate, { valor, prazo, link }) =>
      `Hi, ${nome}! Your request for Casa 210 from ${de} to ${ate} was accepted. To confirm it, pay the ${valor} deposit via Pix by ${prazo} (Brasília time): ${link}`,
  },
  es: {
    confirmar: (nome, de, ate) => `¡Hola, ${nome}! Tu reserva en Casa 210 del ${de} al ${ate} está confirmada. 🎉`,
    recusar: (nome, de, ate) => `¡Hola, ${nome}! Lamentablemente no podemos confirmar Casa 210 del ${de} al ${ate}. ¿Quieres probar otras fechas?`,
    sinal: (nome, de, ate, { valor, prazo, link }) =>
      `¡Hola, ${nome}! Tu solicitud en Casa 210 del ${de} al ${ate} fue aceptada. Para confirmarla, paga la seña de ${valor} por Pix antes del ${prazo} (hora de Brasilia): ${link}`,
  },
};
const mensagem = (tipo, p, extra) =>
  MENSAGENS[p.idioma][tipo](p.nome, formatarData(p.dataInicio, p.idioma), formatarData(p.dataFim, p.idioma), extra);

const periodo = (p) => `${isoParaBrasileiro(p.dataInicio)} a ${isoParaBrasileiro(p.dataFim)}`;

const resumo = (p) => `<dl>
  <dt>Hóspede</dt><dd>${escaparHtml(p.nome)}</dd>
  <dt>Período</dt><dd>${periodo(p)}</dd>
  <dt>Pessoas</dt><dd>${escaparHtml(p.hospedesTexto || '—')}</dd>
  <dt>Total estimado</dt><dd>${escaparHtml(p.totalTexto || '—')}</dd>
  <dt>Contato</dt><dd>${escaparHtml(p.telefone)}<br>${escaparHtml(p.email)}</dd>
</dl>`;

function botaoWhatsApp(p, texto, rotulo = 'Avisar no WhatsApp') {
  const numero = numeroComPais(p.telefone);
  if (!numero) return '';
  const url = `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`;
  return `<a class="botao principal" href="${escaparHtml(url)}">${rotulo}</a>`;
}

const textoEmail = (enviado) =>
  enviado ? '<p>O hóspede foi avisado por e-mail.</p>' : '<p>O hóspede <strong>ainda não foi avisado</strong>: mande uma mensagem.</p>';

const formulario = (id, t, conteudo) => `<form method="post" action="/api/solicitacao">
  <input type="hidden" name="id" value="${escaparHtml(id)}">
  <input type="hidden" name="t" value="${escaparHtml(t)}">
  ${conteudo}
</form>`;

const sinalDisponivel = (pedido) => Boolean(mercadoPagoConfigurado() && linkSinal(pedido.id) && pedido.email);

const valorSugerido = (pedido) =>
  pedido.sinal?.valor ?? (pedido.valorTotal ? Math.round((pedido.valorTotal * CASA.sinal.percentual) / 100) : '');

/** Valor do sinal em reais, ou null se for inválido ou maior que o total. */
function lerValor(texto, pedido) {
  const valor = Math.round(Number(String(texto ?? '').trim().replace(',', '.')) * 100) / 100;
  return valor >= 1 && valor <= (pedido.valorTotal ?? Infinity) ? valor : null;
}

const formularioSinal = (id, t, pedido, rotulo) =>
  formulario(
    id,
    t,
    `<label>Sinal em reais<input type="number" name="valor" inputmode="decimal" min="1" ${
      pedido.valorTotal ? `max="${pedido.valorTotal}"` : ''
    } step="0.01" value="${valorSugerido(pedido)}" required></label>
  <p class="nota">O hóspede tem ${CASA.sinal.horas} horas para pagar, e a reserva é confirmada sozinha quando o Pix cair.${
    pedido.idioma === 'pt' ? '' : ' <strong>Atenção:</strong> este hóspede usou o site em outro idioma, e o Pix exige conta em banco brasileiro.'
  }</p>
  <button class="principal" name="acao" value="sinal">${rotulo}</button>`
  );

function telaPendente(res, id, t, pedido) {
  const comSinal = sinalDisponivel(pedido);
  return responder(res, 200, 'Pedido de reserva', `${resumo(pedido)}
${comSinal ? formularioSinal(id, t, pedido, 'Aceitar e pedir o sinal via Pix') : ''}
${formulario(id, t, `<button class="${comSinal ? 'secundario' : 'principal'}" name="acao" value="confirmar">${
    comSinal ? 'Confirmar sem pedir sinal' : 'Confirmar reserva'
  }</button>
  <button class="recusar" name="acao" value="recusar">Recusar e liberar as datas</button>`)}`);
}

function telaAguardando(res, id, t, pedido, estado, aviso = '') {
  const { valor, ate } = pedido.sinal;
  const aberta = estado === 'aguardando' || estado === 'preparando';
  const link = linkSinal(id);
  const dadosSinal = { valor: formatarMoeda(valor, pedido.idioma), prazo: formatarPrazo(ate, pedido.idioma), link };
  return responder(res, 200, aberta ? 'Aguardando o sinal' : 'O Pix expirou sem pagamento', `${resumo(pedido)}
<dl><dt>Sinal</dt><dd>${formatarMoeda(valor)} · ${aberta ? `até ${formatarPrazo(ate)}` : 'não foi pago'}</dd></dl>
${aviso}
${aberta && link
    ? `<p class="nota">Link para o hóspede pagar:<br><a href="${escaparHtml(link)}" style="word-break: break-all">${escaparHtml(link)}</a></p>
${botaoWhatsApp(pedido, mensagem('sinal', pedido, dadosSinal), 'Enviar o link no WhatsApp')}`
    : ''}
${!aberta && sinalDisponivel(pedido) ? formularioSinal(id, t, pedido, 'Gerar um novo Pix') : ''}
${formulario(id, t, `<button class="secundario" name="acao" value="confirmar">Confirmar sem esperar o Pix</button>
  <button class="recusar" name="acao" value="recusar">${aberta ? 'Cancelar o Pix, recusar' : 'Recusar'} e liberar as datas</button>`)}`);
}

const telaPaga = (res, pedido) =>
  responder(res, 200, 'Reserva confirmada ✅', `${resumo(pedido)}<p>O sinal de <strong>${formatarMoeda(pedido.sinal.valor)}</strong> foi pago via Pix.</p>
${botaoWhatsApp(pedido, mensagem('confirmar', pedido))}`);

/** Cria o Pix, guarda no evento e manda o link ao hóspede. */
async function pedirSinal(res, id, t, pedido, valor) {
  const tentativa = (pedido.sinal?.tentativa ?? 0) + 1;
  const { horas } = CASA.sinal;
  const cobranca = await criarCobranca({ idEvento: id, tentativa, valor, email: pedido.email, horas });
  const ate = new Date(Date.now() + horas * 3_600_000).toISOString();
  await marcarAguardandoSinal(pedido, { cobranca: cobranca.id, valor, ate, tentativa });
  const enviado = await avisarHospede('sinal', pedido, {
    sinal: { valor, ate, link: linkSinal(id) },
    chave: `sinal-pedido/${cobranca.id}`,
  });
  const atualizado = { ...pedido, sinal: { cobranca: cobranca.id, valor, ate, tentativa } };
  return telaAguardando(res, id, t, atualizado, 'aguardando', textoEmail(enviado));
}

export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    return responder(res, 405, 'Método não permitido', '');
  }

  const { id, t, acao, valor: valorEnviado } = lerParametros(req);
  if (!assinaturaValida(id, t)) {
    return responder(res, 403, 'Link inválido', '<p>Abra o link direto do e-mail da solicitação.</p>');
  }

  try {
    const pedido = await buscarPedido(id);
    if (!pedido) {
      return responder(res, 404, 'Pedido não encontrado', '<p>Ele já foi recusado ou apagado da agenda. As datas estão livres.</p>');
    }
    if (pedido.situacao === 'resolvido') {
      if (pedido.sinal?.pago) return telaPaga(res, pedido);
      return responder(res, 200, 'Pedido já resolvido', `${resumo(pedido)}<p>Para mudar algo, edite o evento no Google Agenda.</p>`);
    }

    // Antes de qualquer decisão, confere se o Pix já não foi pago.
    const estado = pedido.situacao === 'aguardando_sinal' ? (await sincronizarSinal(pedido)).estado : null;
    if (estado === 'pago') return telaPaga(res, pedido);
    const pixAberto = estado === 'aguardando' || estado === 'preparando';

    if (req.method === 'GET') {
      return estado ? telaAguardando(res, id, t, pedido, estado) : telaPendente(res, id, t, pedido);
    }

    if (acao === 'sinal') {
      if (!sinalDisponivel(pedido)) return responder(res, 400, 'Pix não configurado', '');
      if (pixAberto) return telaAguardando(res, id, t, pedido, estado); // clique repetido
      const valor = lerValor(valorEnviado, pedido);
      if (!valor) {
        return responder(res, 400, 'Valor do sinal inválido', '<p>Use um valor a partir de R$ 1 e que não passe do total da estadia. Volte e tente de novo.</p>');
      }
      return await pedirSinal(res, id, t, pedido, valor);
    }

    if (acao !== 'confirmar' && acao !== 'recusar') return responder(res, 400, 'Ação inválida', '');

    // Se o hóspede pagar neste instante, o cancelamento falha e nada muda: a página pede para abrir o link de novo.
    if (pixAberto) await cancelarCobranca(pedido.sinal.cobranca);

    if (acao === 'confirmar') {
      await marcarConfirmada(pedido);
      const enviado = await avisarHospede('confirmado', pedido);
      return responder(res, 200, 'Reserva confirmada ✅', `${resumo(pedido)}${textoEmail(enviado)}${botaoWhatsApp(
        pedido,
        mensagem('confirmar', pedido)
      )}`);
    }

    await apagarEvento(id);
    const enviado = await avisarHospede('recusado', pedido);
    return responder(res, 200, 'Pedido recusado', `<p>O evento foi apagado e as datas de ${periodo(pedido)} estão livres de novo.</p>${textoEmail(enviado)}${botaoWhatsApp(
      pedido,
      mensagem('recusar', pedido)
    )}`);
  } catch (erro) {
    console.error('❌ Erro na decisão do pedido:', erro.message);
    return responder(res, 502, 'Não deu certo agora', '<p>Não conseguimos falar com o Google Agenda ou o Mercado Pago. Abra o link de novo em instantes.</p>');
  }
}
