// Dados de contato centralizados (usados pelo botão flutuante, pelo widget de reserva e pelo rodapé).

// Código do país (55) + DDD + número, sem espaços ou traços.
export const NUMERO_WHATSAPP = '5581992726069';

export const linkWhatsApp = (mensagem) => `https://wa.me/${NUMERO_WHATSAPP}?text=${encodeURIComponent(mensagem)}`;

/**
 * Mensagem pré-preenchida com as datas, hóspedes e valor escolhidos no site (sem datas, a padrão).
 * Sai no idioma do hóspede, para ele entender o que está enviando.
 *   i: objeto devolvido por useIdioma()
 */
export function mensagemReserva({ dataInicio, dataFim, hospedes, orcamento }, i) {
  const { contato } = i.t;
  if (!dataInicio || !dataFim || !orcamento) return contato.mensagem;
  return [
    contato.reservar,
    `📅 ${i.data(dataInicio)} ${contato.a} ${i.data(dataFim)} (${i.comum.noites(orcamento.noites)})`,
    `👥 ${i.hospedes(hospedes)}`,
    `💰 ${i.comum.totalEstimado}: ${i.moeda(orcamento.total)}`,
    '',
    contato.disponiveis,
  ].join('\n');
}
