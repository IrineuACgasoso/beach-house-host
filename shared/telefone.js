// shared/telefone.js
// Telefones: aceitamos números brasileiros (com ou sem +55) e estrangeiros começando com "+".

const digitos = (valor) => String(valor ?? '').replace(/\D/g, '');
const ehInternacional = (valor) => String(valor ?? '').trim().startsWith('+');

/** Só os dígitos de um número brasileiro, sem o 55 do país (quando sobra: há DDD 55 no RS). */
function digitosBrasil(valor) {
  const d = digitos(valor);
  return d.length > 11 && d.startsWith('55') ? d.slice(2) : d;
}

/** Máscara progressiva: '82999991234' -> '(82) 99999-1234'. Números com "+" ficam como digitados. */
export function formatarTelefone(valor) {
  if (ehInternacional(valor)) return `+${String(valor).trim().slice(1).replace(/[^\d\s()-]/g, '')}`;
  const d = digitosBrasil(valor);
  if (d.length > 11) return d; // número inválido: mostra tudo em vez de cortar em silêncio
  if (d.length === 0) return '';
  if (d.length <= 2) return `(${d}`;
  const corte = d.length === 11 ? 7 : 6;
  const fim = d.slice(corte);
  return `(${d.slice(0, 2)}) ${d.slice(2, corte)}${fim ? `-${fim}` : ''}`;
}

/** Número completo com código do país, só dígitos (formato do wa.me), ou null se for inválido. */
export function numeroComPais(valor) {
  if (ehInternacional(valor)) {
    const d = digitos(valor);
    if (d.startsWith('55')) return d.length === 12 || d.length === 13 ? d : null;
    return d.length >= 8 && d.length <= 15 ? d : null;
  }
  const d = digitosBrasil(valor);
  return d.length === 10 || d.length === 11 ? `55${d}` : null;
}
