// src/services/dateUtils.js

/**
 * Formata um objeto Date para o formato visual brasileiro 'DD/MM/AAAA'
 */
export const dateToBrazilianString = (date) => {
  if (!date || !(date instanceof Date)) return '';
  return date.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
};
