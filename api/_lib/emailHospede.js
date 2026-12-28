// api/_lib/emailHospede.js — e-mails enviados ao hóspede (pedido recebido, confirmado ou recusado),
// no idioma em que ele usou o site.
import { contarNoites } from '../../shared/datas.js';
import { formatarData, LOCALES, normalizarIdioma } from '../../shared/idiomas.js';
import { textosComuns } from '../../shared/textos.js';
import { escaparHtml, tabelaValores, VERDE, AREIA } from './templateEmail.js';

const TEXTOS = {
  pt: {
    saudacao: (nome) => `Olá, ${nome}!`,
    periodo: 'Período',
    ate: 'até',
    hospedes: 'Hóspedes',
    total: 'Total estimado no pedido',
    valores: 'Valores',
    rodape: 'Você recebeu este e-mail porque seu endereço foi usado em um pedido no site da Casa 210. Se não foi você, ignore.',
    recebido: {
      assunto: 'Recebemos seu pedido de reserva',
      titulo: 'Recebemos seu pedido',
      texto: 'Seu pedido ainda <strong>não é uma reserva confirmada</strong>. Vamos falar com você pelo WhatsApp para combinar os detalhes e confirmar. Nada foi cobrado.',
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
    valores: 'Prices (in Brazilian reais)',
    rodape: 'You received this email because your address was used in a request on the Casa 210 website. If it was not you, please ignore it.',
    recebido: {
      assunto: 'We received your booking request',
      titulo: 'We received your request',
      texto: 'Your request is <strong>not a confirmed booking yet</strong>. We will message you on WhatsApp to arrange the details and confirm. Nothing has been charged.',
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
    valores: 'Precios (en reales brasileños)',
    rodape: 'Recibiste este correo porque tu dirección se usó en una solicitud en el sitio de Casa 210. Si no fuiste tú, ignóralo.',
    recebido: {
      assunto: 'Recibimos tu solicitud de reserva',
      titulo: 'Recibimos tu solicitud',
      texto: 'Tu solicitud todavía <strong>no es una reserva confirmada</strong>. Te escribiremos por WhatsApp para acordar los detalles y confirmar. No se cobró nada.',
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

export function gerarEmailHospede(tipo, { nome, dataInicio, dataFim, hospedesTexto, orcamento, totalTexto, idioma: pedido }) {
  const idioma = normalizarIdioma(pedido);
  const t = TEXTOS[idioma];
  const { assunto, titulo, texto } = t[tipo];
  const noites = textosComuns(idioma).noites(contarNoites(dataInicio, dataFim));
  // Só o primeiro nome, e nunca as observações: assim o formulário não serve para
  // mandar mensagens de terceiros em nosso nome.
  const primeiroNome = escaparHtml(nome.split(' ')[0].slice(0, 30));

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
        ${tipo === 'confirmado' && totalTexto ? `<p style="margin: 8px 0;"><strong>💰 ${t.total}:</strong> ${escaparHtml(totalTexto)}</p>` : ''}
        ${tabelaValores(orcamento, idioma, t.valores)}
      </div>
      <div style="text-align: center; font-size: 12px; color: #94a3b8; border-top: 1px solid #f1f5f9; padding: 16px 24px;">
        ${t.rodape}
      </div>
    </div>`;

  return { assunto: `${assunto} · Casa 210`, html };
}
