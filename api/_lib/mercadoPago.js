// api/_lib/mercadoPago.js — cobrança do sinal via Pix (Orders API do Mercado Pago).
import { createHmac, timingSafeEqual } from 'node:crypto';

const URL_ORDERS = 'https://api.mercadopago.com/v1/orders';
// Separa as cobranças do site de outras que usem a mesma aplicação do Mercado Pago.
const PREFIXO = 'casa210-';

/** As duas chaves são exigidas juntas: sem o segredo do webhook, a confirmação automática não funcionaria. */
export const mercadoPagoConfigurado = () =>
  Boolean(process.env.MERCADO_PAGO_ACCESS_TOKEN && process.env.MERCADO_PAGO_WEBHOOK_SECRET);

async function chamar(caminho, { chave, corpo } = {}) {
  const resposta = await fetch(`${URL_ORDERS}${caminho}`, {
    method: chave ? 'POST' : 'GET',
    headers: {
      Authorization: `Bearer ${process.env.MERCADO_PAGO_ACCESS_TOKEN}`,
      ...(chave ? { 'Content-Type': 'application/json', 'X-Idempotency-Key': chave } : {}),
    },
    ...(corpo ? { body: JSON.stringify(corpo) } : {}),
    signal: AbortSignal.timeout(8000),
  });
  if (!resposta.ok) {
    throw Object.assign(new Error(`Mercado Pago respondeu ${resposta.status}: ${(await resposta.text()).slice(0, 500)}`), {
      status: resposta.status,
    });
  }
  return resposta.json();
}

function estadoDaOrder({ status, status_detail: detalhe }) {
  if (status === 'processed') return detalhe === 'accredited' ? 'pago' : 'devolvido';
  if (status === 'action_required') return 'aguardando';
  if (status === 'created' || status === 'processing') return 'preparando';
  if (['canceled', 'failed', 'expired'].includes(status)) return 'expirado';
  return 'devolvido'; // refunded, charged_back
}

function resumir(order) {
  const pix = order.transactions?.payments?.[0]?.payment_method ?? {};
  const referencia = String(order.external_reference ?? '');
  return {
    id: order.id,
    estado: estadoDaOrder(order),
    valor: Number(order.total_amount),
    idEvento: referencia.startsWith(PREFIXO) ? referencia.slice(PREFIXO.length) : null,
    copiaECola: pix.qr_code ?? null,
    qrBase64: pix.qr_code_base64 ?? null,
  };
}

/** `tentativa` muda a cada novo Pix do mesmo pedido; um clique repetido devolve a mesma cobrança. */
export async function criarCobranca({ idEvento, tentativa, valor, email, horas }) {
  const quantia = valor.toFixed(2);
  return resumir(
    await chamar('', {
      chave: `${PREFIXO}${idEvento}-${tentativa}-${quantia}`,
      corpo: {
        type: 'online',
        processing_mode: 'automatic',
        total_amount: quantia,
        external_reference: `${PREFIXO}${idEvento}`,
        transactions: {
          payments: [
            { amount: quantia, payment_method: { id: 'pix', type: 'bank_transfer' }, expiration_time: `PT${horas}H` },
          ],
        },
        payer: { email },
      },
    })
  );
}

export const obterCobranca = async (id) => resumir(await chamar(`/${encodeURIComponent(id)}`));

export async function cancelarCobranca(id) {
  await chamar(`/${encodeURIComponent(id)}/cancel`, { chave: `cancelar-${id}` });
}

/** Confere se a notificação veio mesmo do Mercado Pago (cabeçalho x-signature). */
export function assinaturaWebhookValida({ assinatura, requestId, dataId }) {
  const segredo = process.env.MERCADO_PAGO_WEBHOOK_SECRET;
  if (!segredo || typeof assinatura !== 'string' || typeof dataId !== 'string') return false;
  const partes = Object.fromEntries(assinatura.split(',').map((parte) => parte.trim().split('=')));
  if (!partes.ts || !partes.v1) return false;
  const recebida = Buffer.from(partes.v1);
  // O id das orders tem letras maiúsculas, e há versões da documentação que mandam assiná-lo em minúsculas.
  return [dataId, dataId.toLowerCase()].some((id) => {
    const texto = `id:${id};${requestId ? `request-id:${requestId};` : ''}ts:${partes.ts};`;
    const esperada = Buffer.from(createHmac('sha256', segredo).update(texto).digest('hex'));
    return esperada.length === recebida.length && timingSafeEqual(esperada, recebida);
  });
}
