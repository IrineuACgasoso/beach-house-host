// Versão da política aceita pelo hóspede (gravada junto do pedido).
// Mudou o texto de public/privacidade*.html? Atualize a data aqui e nas três páginas.
export const VERSAO_POLITICA = '2026-12-29';
export const urlPolitica = (idioma = 'pt') => (idioma === 'pt' ? '/privacidade.html' : `/privacidade-${idioma}.html`);
