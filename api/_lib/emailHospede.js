// api/_lib/emailHospede.js — e-mails enviados ao hóspede (pedido recebido, sinal, confirmado ou recusado),
// no idioma em que ele usou o site.
import { contarNoites } from '../../shared/datas.js';
import { formatarData, formatarPrazo, LOCALES, normalizarIdioma } from '../../shared/idiomas.js';
import { formatarMoeda } from '../../shared/precos.js';
import { textosComuns } from '../../shared/textos.js';
import { escaparHtml, tabelaValores, VERDE, AREIA } from './templateEmail.js';

const TEXTOS = {
  pt: {
    saudacao: (nome) => `Olá, ${nome}!`,
    periodo: 'Período',
    ate: 'até',
    hospedes: 'Hóspedes',
    total: 'Total estimado no pedido',
    sinalValor: 'Sinal',
    sinalPago: 'Sinal pago',
    prazo: (quando) => `Pague até ${quando} (horário de Brasília).`,
    pagar: 'Pagar com Pix',
    valores: 'Valores',
    rodape: 'Você recebeu este e-mail porque seu endereço foi usado em um pedido no site da Casa 210. Se não foi você, ignore.',
    recebido: {
      assunto: 'Recebemos seu pedido de reserva',
      titulo: 'Recebemos seu pedido',
      texto: 'Seu pedido ainda <strong>não é uma reserva confirmada</strong>. Vamos falar com você pelo WhatsApp para combinar os detalhes e confirmar. Nada foi cobrado.',
    },
    sinal: {
      assunto: 'Falta o sinal para confirmar sua reserva',
      titulo: 'Seu pedido foi aceito',
      texto: 'Pague o sinal para garantir as datas. A reserva é confirmada assim que o Pix cair.',
    },
    confirmado: {
      assunto: 'Sua reserva está confirmada',
      titulo: 'Reserva confirmada! 🎉',
      texto: 'Suas datas estão garantidas. Os detalhes da chegada serão combinados pelo WhatsApp.',
    },
    recusado: {
      assunto: 'Sobre o seu pedido de reserva',
      titulo: 'Não conseguimos confirmar seu pedido',
      texto: 'Infelizmente não poderemos receber você nessas datas. Se puder em outro período, faça um novo pedido pelo site.',
    },
  },
  en: {
    saudacao: (nome) => `Hi, ${nome}!`,
    periodo: 'Dates',
    ate: 'to',
    hospedes: 'Guests',
    total: 'Estimated total in your request',
    sinalValor: 'Deposit',
    sinalPago: 'Deposit paid',
    prazo: (quando) => `Please pay by ${quando} (Brasília time).`,
    pagar: 'Pay with Pix',
    valores: 'Prices (in Brazilian reais)',
    rodape: 'You received this email because your address was used in a request on the Casa 210 website. If it was not you, please ignore it.',
    recebido: {
      assunto: 'We received your booking request',
      titulo: 'We received your request',
      texto: 'Your request is <strong>not a confirmed booking yet</strong>. We will message you on WhatsApp to arrange the details and confirm. Nothing has been charged.',
    },
    sinal: {
      assunto: 'Pay the deposit to confirm your booking',
      titulo: 'Your request was accepted',
      texto: 'Pay the deposit to secure your dates. The booking is confirmed as soon as the Pix arrives. Pix requires an account at a Brazilian bank: if you do not have one, message us on WhatsApp.',
    },
    confirmado: {
      assunto: 'Your booking is confirmed',
      titulo: 'Booking confirmed! 🎉',
      texto: 'Your dates are secured. We will arrange the arrival details on WhatsApp.',
    },
    recusado: {
      assunto: 'About your booking request',
      titulo: 'We could not confirm your request',
      texto: 'Unfortunately we cannot host you on these dates. If other dates work for you, please send a new request on the website.',
    },
  },
  es: {
    saudacao: (nome) => `¡Hola, ${nome}!`,
    periodo: 'Fechas',
    ate: 'al',
    hospedes: 'Huéspedes',
    total: 'Total estimado en la solicitud',
    sinalValor: 'Seña',
    sinalPago: 'Seña pagada',
    prazo: (quando) => `Paga antes del ${quando} (hora de Brasilia).`,
    pagar: 'Pagar con Pix',
    valores: 'Precios (en reales brasileños)',
    rodape: 'Recibiste este correo porque tu dirección se usó en una solicitud en el sitio de Casa 210. Si no fuiste tú, ignóralo.',
    recebido: {
      assunto: 'Recibimos tu solicitud de reserva',
      titulo: 'Recibimos tu solicitud',
      texto: 'Tu solicitud todavía <strong>no es una reserva confirmada</strong>. Te escribiremos por WhatsApp para acordar los detalles y confirmar. No se cobró nada.',
    },
    sinal: {
      assunto: 'Falta la seña para confirmar tu reserva',
      titulo: 'Tu solicitud fue aceptada',
      texto: 'Paga la seña para garantizar las fechas. La reserva se confirma en cuanto llegue el Pix. Pix requiere una cuenta en un banco de Brasil: si no tienes una, escríbenos por WhatsApp.',
    },
    confirmado: {
      assunto: 'Tu reserva está confirmada',
      titulo: '¡Reserva confirmada! 🎉',
      texto: 'Tus fechas están garantizadas. Acordaremos los detalles de la llegada por WhatsApp.',
    },
    recusado: {
      assunto: 'Sobre tu solicitud de reserva',
      titulo: 'No pudimos confirmar tu solicitud',
      texto: 'Lamentablemente no podremos recibirte en esas fechas. Si puedes en otro período, haz una nueva solicitud en el sitio.',
    },
  },
};

export function gerarEmailHospede(tipo, { nome, dataInicio, dataFim, hospedesTexto, orcamento, totalTexto, sinal, idioma: pedido }) {
  const idioma = normalizarIdioma(pedido);
  const t = TEXTOS[idioma];
  const { assunto, titulo, texto } = t[tipo];
  const noites = textosComuns(idioma).noites(contarNoites(dataInicio, dataFim));
  // Só o primeiro nome, e nunca as observações: assim o formulário não serve para
  // mandar mensagens de terceiros em nosso nome.
  const primeiroNome = escaparHtml(nome.split(' ')[0].slice(0, 30));

  const linhaSinal = sinal
    ? `<p style="margin: 8px 0;"><strong>💠 ${sinal.pago ? t.sinalPago : t.sinalValor}:</strong> ${formatarMoeda(sinal.valor, idioma)}</p>`
    : '';
  const botaoPagar = sinal?.link
    ? `<p>${t.prazo(formatarPrazo(sinal.ate, idioma))}</p>
        <p style="text-align: center; margin: 24px 0 8px;"><a href="${escaparHtml(sinal.link)}" style="background-color: ${VERDE}; color: #ffffff; text-decoration: none; padding: 14px 28px; font-weight: bold; border-radius: 999px; display: inline-block;">${t.pagar}</a></p>`
    : '';

  const html = `
    <div lang="${LOCALES[idioma]}" style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 16px; overflow: hidden; background-color: #ffffff;">
      <div style="background-color: ${VERDE}; color: #ffffff; padding: 24px; text-align: center;">
        <p style="margin: 0; font-size: 12px; letter-spacing: 2px; text-transform: uppercase; color: ${AREIA};">Casa 210 · Maragogi</p>
        <h1 style="margin: 8px 0 0; font-size: 22px;">${titulo}</h1>
      </div>
      <div style="padding: 24px; color: #334155; line-height: 1.6; font-size: 15px;">
        <p style="margin-top: 0;">${t.saudacao(primeiroNome)}</p>
        <p>${texto}</p>
        <p style="margin: 8px 0;"><strong>📅 ${t.periodo}:</strong> ${formatarData(dataInicio, idioma)} ${t.ate} ${formatarData(dataFim, idioma)} (${noites})</p>
        ${hospedesTexto ? `<p style="margin: 8px 0;"><strong>👥 ${t.hospedes}:</strong> ${escaparHtml(hospedesTexto)}</p>` : ''}
        ${(tipo === 'confirmado' || tipo === 'sinal') && totalTexto ? `<p style="margin: 8px 0;"><strong>💰 ${t.total}:</strong> ${escaparHtml(totalTexto)}</p>` : ''}
        ${linhaSinal}
        ${tabelaValores(orcamento, idioma, t.valores)}
        ${botaoPagar}
      </div>
      <div style="text-align: center; font-size: 12px; color: #94a3b8; border-top: 1px solid #f1f5f9; padding: 16px 24px;">
        ${t.rodape}
      </div>
    </div>`;

  return { assunto: `${assunto} · Casa 210`, html };
}
