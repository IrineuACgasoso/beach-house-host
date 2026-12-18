// src/services/contato.js
// Dados de contato centralizados (usados pelo botão flutuante e pelo rodapé).

// Código do país (55) + DDD + número, sem espaços ou traços.
export const NUMERO_WHATSAPP = '5581992726069';

export const MENSAGEM_PADRAO =
  'Olá! Estava no site e gostaria de saber mais sobre o aluguel da Casa da Praia.';

export const linkWhatsApp = (mensagem = MENSAGEM_PADRAO) =>
  `https://wa.me/${NUMERO_WHATSAPP}?text=${encodeURIComponent(mensagem)}`;
