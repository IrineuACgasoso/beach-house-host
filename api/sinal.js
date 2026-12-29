// api/sinal.js
// Página do hóspede para pagar o sinal via Pix (link assinado, diferente do link do anfitrião).
// GET ?id&t           → página com QR Code e "Pix copia e cola"
// GET ?id&t&formato=json → { estado }: a página consulta de tempos em tempos para mostrar a confirmação
import { assinaturaValida } from './_lib/links.js';
import { buscarPedido, sincronizarSinal } from './_lib/pedido.js';
import { responderPagina } from './_lib/pagina.js';
import { escaparHtml } from './_lib/templateEmail.js';
import { formatarData, formatarPrazo, IDIOMA_PADRAO, LOCALES } from '../shared/idiomas.js';
import { formatarMoeda } from '../shared/precos.js';

const TEXTOS = {
  pt: {
    invalido: ['Link inválido', 'Abra o link exatamente como você o recebeu.'],
    inativo: ['Pedido não encontrado', 'Este pedido não está mais ativo. Fale com a gente pelo WhatsApp e não faça o pagamento.'],
    expirado: ['Este Pix expirou', 'Fale com a gente pelo WhatsApp para receber um novo.'],
    preparando: ['Gerando seu Pix…', 'Leva só alguns segundos. A página se atualiza sozinha.'],
    pago: ['Reserva confirmada! 🎉', 'Recebemos o sinal e suas datas estão garantidas. Os detalhes da chegada serão combinados pelo WhatsApp.'],
    confirmada: ['Reserva confirmada! 🎉', 'Suas datas estão garantidas e não é preciso pagar este Pix.'],
    erro: ['Não deu certo agora', 'Não conseguimos consultar o pagamento. Abra o link de novo em instantes.'],
    pagar: 'Pague o sinal para confirmar',
    periodo: 'Período', ate: 'a', sinal: 'Sinal', total: 'Total da estadia', prazo: 'Pague até', fuso: 'horário de Brasília',
    qr: 'QR Code do Pix', codigo: 'Pix copia e cola', copiar: 'Copiar código', copiado: 'Código copiado ✓',
    nota: 'No aplicativo do seu banco, escolha pagar com Pix e leia o QR Code ou cole o código. A confirmação aparece aqui em instantes.',
  },
  en: {
    invalido: ['Invalid link', 'Please open the link exactly as you received it.'],
    inativo: ['Request not found', 'This request is no longer active. Please message us on WhatsApp and do not pay.'],
    expirado: ['This Pix has expired', 'Message us on WhatsApp to get a new one.'],
    preparando: ['Preparing your Pix…', 'It only takes a few seconds. This page updates by itself.'],
    pago: ['Booking confirmed! 🎉', 'We received your deposit and your dates are secured. We will arrange the arrival details on WhatsApp.'],
    confirmada: ['Booking confirmed! 🎉', 'Your dates are secured and you do not need to pay this Pix.'],
    erro: ['Something went wrong', 'We could not check the payment. Please open the link again shortly.'],
    pagar: 'Pay the deposit to confirm',
    periodo: 'Dates', ate: 'to', sinal: 'Deposit', total: 'Total for the stay', prazo: 'Pay by', fuso: 'Brasília time',
    qr: 'Pix QR code', codigo: 'Pix code', copiar: 'Copy code', copiado: 'Code copied ✓',
    nota: 'Pix requires an account at a Brazilian bank. In your bank app, choose Pix and scan the QR code or paste the code. If you cannot use Pix, message us on WhatsApp.',
  },
  es: {
    invalido: ['Enlace no válido', 'Abre el enlace exactamente como lo recibiste.'],
    inativo: ['Solicitud no encontrada', 'Esta solicitud ya no está activa. Escríbenos por WhatsApp y no realices el pago.'],
    expirado: ['Este Pix venció', 'Escríbenos por WhatsApp para recibir uno nuevo.'],
    preparando: ['Generando tu Pix…', 'Tarda solo unos segundos. La página se actualiza sola.'],
    pago: ['¡Reserva confirmada! 🎉', 'Recibimos la seña y tus fechas están garantizadas. Acordaremos los detalles de la llegada por WhatsApp.'],
    confirmada: ['¡Reserva confirmada! 🎉', 'Tus fechas están garantizadas y no hace falta pagar este Pix.'],
    erro: ['Algo salió mal', 'No pudimos consultar el pago. Abre el enlace de nuevo en unos instantes.'],
    pagar: 'Paga la seña para confirmar',
    periodo: 'Fechas', ate: 'al', sinal: 'Seña', total: 'Total de la estadía', prazo: 'Paga antes del', fuso: 'hora de Brasilia',
    qr: 'Código QR de Pix', codigo: 'Código Pix', copiar: 'Copiar código', copiado: 'Código copiado ✓',
    nota: 'Pix requiere una cuenta en un banco de Brasil. En la app de tu banco, elige Pix y escanea el código QR o pega el código. Si no puedes usar Pix, escríbenos por WhatsApp.',
  },
};

// Copiar o código e recarregar quando a situação mudar (só com a página visível).
const script = (estado) => `
const botao = document.getElementById('copiar');
botao?.addEventListener('click', async () => {
  const campo = document.getElementById('codigo');
  let copiou = true;
  try { await navigator.clipboard.writeText(campo.value); }
  catch { campo.select(); copiou = document.execCommand('copy'); } // navegadores dentro de outros apps
  if (copiou) botao.textContent = botao.dataset.copiado;
});
setInterval(async () => {
  if (document.hidden) return;
  try {
    const resposta = await fetch(location.href + '&formato=json');
    if ([200, 404].includes(resposta.status) && (await resposta.json()).estado !== '${estado}') location.reload();
  } catch {}
}, ${estado === 'preparando' ? 4000 : 10000});`;

function telaPagar(pedido, { copiaECola, qrBase64 }, t) {
  const { idioma, sinal } = pedido;
  const imagem = /^[A-Za-z0-9+/=]+$/.test(qrBase64 ?? '')
    ? `<img class="qr" alt="${t.qr}" src="data:image/png;base64,${qrBase64}">`
    : '';
  return `<dl>
  <dt>${t.sinal}</dt><dd>${formatarMoeda(sinal.valor, idioma)}</dd>
  <dt>${t.prazo}</dt><dd>${formatarPrazo(sinal.ate, idioma)} (${t.fuso})</dd>
  <dt>${t.periodo}</dt><dd>${formatarData(pedido.dataInicio, idioma)} ${t.ate} ${formatarData(pedido.dataFim, idioma)}</dd>
  ${pedido.valorTotal ? `<dt>${t.total}</dt><dd>${formatarMoeda(pedido.valorTotal, idioma)}</dd>` : ''}
</dl>
${imagem}
<label>${t.codigo}<textarea id="codigo" rows="4" readonly>${escaparHtml(copiaECola)}</textarea></label>
<button id="copiar" class="principal" type="button" aria-live="polite" data-copiado="${t.copiado}">${t.copiar}</button>
<p class="nota">${t.nota}</p>`;
}

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ erro: 'Método não permitido' });
  }

  const { id, t: assinatura, formato } = req.query ?? {};
  let idioma = IDIOMA_PADRAO;
  const responder = (status, estado, conteudo, opcoes) => {
    if (formato === 'json') {
      res.setHeader('Cache-Control', 'no-store');
      return res.status(status).json({ estado });
    }
    const [titulo, texto] = conteudo ?? TEXTOS[idioma][estado];
    return responderPagina(res, status, titulo, conteudo ? texto : `<p>${texto}</p>`, { lang: LOCALES[idioma], ...opcoes });
  };

  if (!assinaturaValida(id, assinatura, 'sinal')) return responder(403, 'invalido');

  try {
    const pedido = await buscarPedido(id);
    if (!pedido?.sinal) return responder(404, 'inativo');
    idioma = pedido.idioma;

    // Confirmado pelo anfitrião por fora do Pix: a cobrança foi cancelada e não há o que pagar.
    if (pedido.confirmada && !pedido.sinal.pago) return responder(200, 'confirmada');

    const sinal = await sincronizarSinal(pedido);
    if (sinal.estado === 'pago') return responder(200, 'pago');
    if (sinal.estado === 'expirado' || sinal.estado === 'devolvido') return responder(200, 'expirado');
    if (sinal.estado === 'preparando' || !sinal.copiaECola) {
      return responder(200, 'preparando', null, { script: script('preparando') });
    }
    const t = TEXTOS[idioma];
    return responder(200, 'aguardando', [t.pagar, telaPagar(pedido, sinal, t)], { script: script('aguardando') });
  } catch (erro) {
    console.error('❌ Erro na página do sinal:', erro.message);
    return responder(502, 'erro');
  }
}
