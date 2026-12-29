// api/webhook-mercadopago.js
// Aviso do Mercado Pago de que uma cobrança mudou. A notificação só diz QUAL cobrança olhar:
// a situação e o valor são sempre buscados na API deles.
// Responder diferente de 200 faz o Mercado Pago tentar de novo mais tarde.
import { assinaturaWebhookValida, mercadoPagoConfigurado, obterCobranca } from './_lib/mercadoPago.js';
import { buscarPedido, registrarPagamento } from './_lib/pedido.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ erro: 'Método não permitido' });
  }
  if (!mercadoPagoConfigurado()) return res.status(503).json({ erro: 'Pix não configurado' });

  const dataId = req.query?.['data.id'];
  const valida = assinaturaWebhookValida({
    assinatura: req.headers?.['x-signature'],
    requestId: req.headers?.['x-request-id'],
    dataId,
  });
  if (!valida) return res.status(401).json({ erro: 'Assinatura inválida' });
  if (req.query.type !== 'order') return res.status(200).json({ ignorado: true });

  try {
    const cobranca = await obterCobranca(dataId);
    if (cobranca.estado === 'pago' && cobranca.idEvento) {
      await registrarPagamento(await buscarPedido(cobranca.idEvento), cobranca);
    }
    return res.status(200).json({ ok: true });
  } catch (erro) {
    // O botão "Simular notificação" do painel manda uma cobrança que não existe.
    if (erro.status === 404) return res.status(200).json({ ignorado: true });
    console.error('❌ Erro ao tratar o aviso do Mercado Pago:', erro.message);
    return res.status(500).json({ erro: 'Tente de novo' });
  }
}
