// src/services/contato.js
// Dados de contato centralizados (usados pelo botão flutuante, pelo widget de reserva e pelo rodapé).
import { isoParaBrasileiro } from '../../shared/datas.js';
import { descreverHospedes, formatarMoeda } from '../../shared/precos.js';

// Código do país (55) + DDD + número, sem espaços ou traços.
export const NUMERO_WHATSAPP = '5581992726069';

export const MENSAGEM_PADRAO =
  'Olá! Estava no site e gostaria de saber mais sobre o aluguel da Casa da Praia.';

export const linkWhatsApp = (mensagem = MENSAGEM_PADRAO) =>
  `https://wa.me/${NUMERO_WHATSAPP}?text=${encodeURIComponent(mensagem)}`;

/** Mensagem pré-preenchida com as datas, hóspedes e valor escolhidos no site. */
export function mensagemReserva({ dataInicio, dataFim, hospedes, orcamento }) {
  if (!dataInicio || !dataFim || !orcamento) return MENSAGEM_PADRAO;
  const { noites, total } = orcamento;
  return [
    'Olá! Vi a Casa 210 no site e gostaria de reservar:',
    `📅 ${isoParaBrasileiro(dataInicio)} a ${isoParaBrasileiro(dataFim)} (${noites} ${noites === 1 ? 'noite' : 'noites'})`,
    `👥 ${descreverHospedes(hospedes)}`,
    `💰 Total estimado: ${formatarMoeda(total)}`,
    '',
    'As datas estão disponíveis?',
  ].join('\n');
}
