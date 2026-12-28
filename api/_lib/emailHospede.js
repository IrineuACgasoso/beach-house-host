// api/_lib/emailHospede.js — e-mails enviados ao hóspede (pedido recebido, confirmado ou recusado).
import { isoParaBrasileiro, contarNoites } from '../../shared/datas.js';
import { escaparHtml, tabelaValores, VERDE, AREIA } from './templateEmail.js';

const TEXTOS = {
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
};

export function gerarEmailHospede(tipo, { nome, dataInicio, dataFim, hospedesTexto, orcamento, totalTexto }) {
  const { assunto, titulo, texto } = TEXTOS[tipo];
  const noites = contarNoites(dataInicio, dataFim);
  // Só o primeiro nome, e nunca as observações: assim o formulário não serve para
  // mandar mensagens de terceiros em nosso nome.
  const primeiroNome = escaparHtml(nome.split(' ')[0].slice(0, 30));

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 16px; overflow: hidden; background-color: #ffffff;">
      <div style="background-color: ${VERDE}; color: #ffffff; padding: 24px; text-align: center;">
        <p style="margin: 0; font-size: 12px; letter-spacing: 2px; text-transform: uppercase; color: ${AREIA};">Casa 210 · Maragogi</p>
        <h1 style="margin: 8px 0 0; font-size: 22px;">${titulo}</h1>
      </div>
      <div style="padding: 24px; color: #334155; line-height: 1.6; font-size: 15px;">
        <p style="margin-top: 0;">Olá, ${primeiroNome}!</p>
        <p>${texto}</p>
        <p style="margin: 8px 0;"><strong>📅 Período:</strong> ${isoParaBrasileiro(dataInicio)} até ${isoParaBrasileiro(dataFim)} (${noites} ${noites === 1 ? 'noite' : 'noites'})</p>
        ${hospedesTexto ? `<p style="margin: 8px 0;"><strong>👥 Hóspedes:</strong> ${escaparHtml(hospedesTexto)}</p>` : ''}
        ${tipo === 'confirmado' && totalTexto ? `<p style="margin: 8px 0;"><strong>💰 Total estimado no pedido:</strong> ${escaparHtml(totalTexto)}</p>` : ''}
        ${tabelaValores(orcamento)}
      </div>
      <div style="text-align: center; font-size: 12px; color: #94a3b8; border-top: 1px solid #f1f5f9; padding: 16px 24px;">
        Você recebeu este e-mail porque seu endereço foi usado em um pedido no site da Casa 210. Se não foi você, ignore.
      </div>
    </div>`;

  return { assunto: `${assunto} · Casa 210`, html };
}
