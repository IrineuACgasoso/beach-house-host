// api/_lib/pedido.js — o pedido guardado no evento da agenda e as mudanças de situação dele.
//
// ⏳ pendente → ✅ confirmada                         (o anfitrião confirma direto)
// ⏳ pendente → 💠 aguardando_sinal → ✅ confirmada   (o Pix pago confirma sozinho)
import { obterEvento, atualizarEvento } from './google.js';
import { obterCobranca } from './mercadoPago.js';
import { enviarEmail, podeEscreverAoHospede } from './email.js';
import { gerarEmailHospede } from './emailHospede.js';
import { escaparHtml } from './templateEmail.js';
import { isoParaBrasileiro } from '../../shared/datas.js';
import { normalizarIdioma } from '../../shared/idiomas.js';
import { descreverHospedes, formatarMoeda } from '../../shared/precos.js';

const COR_CONFIRMADA = '10'; // "Basil" (verde) no Google Agenda
const COR_AGUARDANDO = '7'; // "Peacock" (azul)

const naoExisteMais = (erro) => [404, 410].includes(Number(erro?.status ?? erro?.code));

// Se o anfitrião já renomeou o evento à mão, a decisão é dele: os botões não mexem mais nele.
function situacaoDoEvento(situacao, titulo = '') {
  if (situacao === 'pendente' && titulo.startsWith('⏳')) return 'pendente';
  if (situacao === 'aguardando_sinal' && titulo.startsWith('💠')) return 'aguardando_sinal';
  return 'resolvido';
}

/** Evento da agenda, ou null se ele já foi apagado. */
export async function buscarEvento(id) {
  try {
    const evento = await obterEvento(id);
    return evento && evento.status !== 'cancelled' ? evento : null;
  } catch (erro) {
    if (naoExisteMais(erro)) return null;
    throw erro;
  }
}

/** Dados do pedido guardados no evento, ou null se ele já foi apagado. */
export async function buscarPedido(id) {
  const evento = await buscarEvento(id);
  return evento && pedidoDoEvento({ ...evento, id });
}

export function pedidoDoEvento(evento) {
  const dados = evento.extendedProperties?.private ?? {};
  return {
    id: evento.id,
    doSite: Boolean(dados.situacao), // false: evento criado à mão na agenda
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
    descricao: evento.description ?? '',
    situacao: situacaoDoEvento(dados.situacao, evento.summary),
    confirmada: dados.situacao === 'confirmada',
    sinal: dados.sinalCobranca
      ? {
          cobranca: dados.sinalCobranca,
          valor: Number(dados.sinalValor),
          ate: dados.sinalAte,
          tentativa: Number(dados.sinalTentativa) || 1,
          pago: dados.sinalPago === dados.sinalCobranca,
        }
      : null,
  };
}

export async function marcarConfirmada(pedido) {
  await atualizarEvento(pedido.id, {
    summary: `✅ Reserva: ${pedido.nome}`,
    colorId: COR_CONFIRMADA,
    extendedProperties: { private: { situacao: 'confirmada' } },
  });
}

export async function marcarAguardandoSinal(pedido, { cobranca, valor, ate, tentativa }) {
  await atualizarEvento(pedido.id, {
    summary: `💠 Aguardando sinal: ${pedido.nome}`,
    colorId: COR_AGUARDANDO,
    extendedProperties: {
      private: {
        situacao: 'aguardando_sinal',
        sinalCobranca: cobranca,
        sinalValor: String(valor),
        sinalAte: ate,
        sinalTentativa: String(tentativa),
      },
    },
  });
}

/**
 * Avisa o hóspede por e-mail, se houver domínio configurado. Falha aqui não desfaz a decisão.
 * @returns {Promise<boolean>} true se o e-mail saiu
 */
export async function avisarHospede(tipo, pedido, { sinal, chave } = {}) {
  if (!podeEscreverAoHospede() || !pedido.email) return false;
  try {
    const { assunto, html } = gerarEmailHospede(tipo, {
      ...pedido,
      hospedesTexto: pedido.grupo ? descreverHospedes(pedido.grupo, pedido.idioma) : pedido.hospedesTexto,
      totalTexto: pedido.valorTotal ? formatarMoeda(pedido.valorTotal, pedido.idioma) : pedido.totalTexto,
      sinal,
    });
    await enviarEmail({ para: pedido.email, assunto, html, responderPara: process.env.RESEND_REPLY_TO, chave });
    return true;
  } catch (erro) {
    console.error('⚠️ Decisão salva, mas o e-mail ao hóspede falhou:', erro.message);
    return false;
  }
}

async function avisarAnfitriao(assunto, paragrafos, chave) {
  const { RESEND_API_KEY, RESEND_TO_EMAIL } = process.env;
  if (!RESEND_API_KEY || !RESEND_TO_EMAIL) return;
  try {
    const html = `<div style="font: 15px/1.6 Arial, sans-serif; color: #334155;">${paragrafos
      .map((p) => `<p>${escaparHtml(p)}</p>`)
      .join('')}</div>`;
    await enviarEmail({ para: RESEND_TO_EMAIL, assunto, html, chave });
  } catch (erro) {
    console.error('⚠️ O e-mail ao anfitrião sobre o Pix falhou:', erro.message);
  }
}

/** Pix que caiu na conta, mas não corresponde a um pedido em aberto: só o anfitrião pode resolver. */
async function alertarPixSemPedido(cobranca) {
  console.error(`⚠️ Pix ${cobranca.id} pago sem pedido correspondente.`);
  await avisarAnfitriao(
    `⚠️ Pix de ${formatarMoeda(cobranca.valor)} precisa da sua atenção`,
    [
      `Um sinal de ${formatarMoeda(cobranca.valor)} foi pago, mas o pedido foi apagado, já estava resolvido ou o valor não confere.`,
      `Procure a cobrança ${cobranca.id} no Mercado Pago e fale com o hóspede para devolver o valor ou refazer a reserva.`,
    ],
    `pix-sem-pedido/${cobranca.id}`
  );
}

/**
 * Pix pago → reserva confirmada. O webhook e a página do hóspede podem chegar aqui ao mesmo tempo:
 * a gravação é igual nas duas vezes e a chave dos e-mails impede o envio repetido.
 */
export async function registrarPagamento(pedido, cobranca) {
  if (pedido?.sinal?.pago && pedido.sinal.cobranca === cobranca.id) return;
  const confere =
    pedido?.sinal?.cobranca === cobranca.id && pedido.sinal.valor === cobranca.valor;
  if (!confere) return alertarPixSemPedido(cobranca);

  const valor = formatarMoeda(cobranca.valor);
  await atualizarEvento(pedido.id, {
    ...(pedido.situacao === 'aguardando_sinal' ? { summary: `✅ Reserva: ${pedido.nome}`, colorId: COR_CONFIRMADA } : {}),
    description: `${pedido.descricao}\n\n💠 Sinal de ${valor} pago via Pix (Mercado Pago ${cobranca.id})`.trim(),
    extendedProperties: { private: { situacao: 'confirmada', sinalPago: cobranca.id } },
  });
  console.log(`✅ Sinal pago: ${cobranca.id}`);

  await Promise.all([
    avisarAnfitriao(
      `✅ Sinal pago: ${pedido.nome} · ${valor}`,
      [
        `${pedido.nome} pagou o sinal de ${valor} e a reserva de ${isoParaBrasileiro(pedido.dataInicio)} a ${isoParaBrasileiro(pedido.dataFim)} foi confirmada na agenda.`,
        ...(pedido.valorTotal ? [`Falta receber: ${formatarMoeda(pedido.valorTotal - cobranca.valor)}.`] : []),
        `WhatsApp: ${pedido.telefone}`,
      ],
      `sinal-pago-anfitriao/${cobranca.id}`
    ),
    avisarHospede('confirmado', pedido, {
      sinal: { valor: cobranca.valor, pago: true },
      chave: `sinal-pago-hospede/${cobranca.id}`,
    }),
  ]);
}

/**
 * Situação atual do Pix de um pedido. Se já foi pago, confirma a reserva na hora, mesmo que o webhook não tenha chegado.
 * @returns {Promise<{ estado: 'preparando'|'aguardando'|'pago'|'expirado'|'devolvido', copiaECola?, qrBase64? }>}
 */
export async function sincronizarSinal(pedido) {
  if (pedido.sinal.pago) return { estado: 'pago' };
  const cobranca = await obterCobranca(pedido.sinal.cobranca);
  if (cobranca.estado === 'pago') await registrarPagamento(pedido, cobranca);
  return cobranca;
}
