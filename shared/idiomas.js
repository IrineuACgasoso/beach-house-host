// shared/idiomas.js — idiomas do site e formatos de data, hora e texto. Usado no site, na API e nos e-mails.

import { FUSO_CASA } from './datas.js';

export const IDIOMAS = ['pt', 'en', 'es'];
export const IDIOMA_PADRAO = 'pt';

/** Código completo (atributo lang, calendário e formatos). */
export const LOCALES = { pt: 'pt-BR', en: 'en-US', es: 'es-AR' };

export const normalizarIdioma = (valor) => (IDIOMAS.includes(valor) ? valor : IDIOMA_PADRAO);

/** Endereço de cada versão: / (português), /en/ e /es/. */
export const caminhoDoIdioma = (idioma) => (idioma === IDIOMA_PADRAO ? '/' : `/${idioma}/`);
export const idiomaDoCaminho = (caminho) => normalizarIdioma(caminho.split('/')[1]);

/**
 * Troca cada { pt, en, es } pelo texto do idioma, em qualquer profundidade.
 * Texto simples continua igual nos três idiomas; tradução que faltar aparece em português.
 */
export function localizar(valor, idioma) {
  if (Array.isArray(valor)) return valor.map((item) => localizar(item, idioma));
  if (!valor || typeof valor !== 'object') return valor;
  if ('pt' in valor) return valor[idioma] ?? valor.pt;
  return Object.fromEntries(Object.entries(valor).map(([chave, item]) => [chave, localizar(item, idioma)]));
}

const MESES_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** '2027-01-12' -> '12/01/2027'; em inglês '12 Jan 2027', porque 01/12 seria lido como 12 de janeiro. */
export function formatarData(iso, idioma = IDIOMA_PADRAO) {
  const [ano, mes, dia] = iso.split('-');
  return idioma === 'en' ? `${Number(dia)} ${MESES_EN[mes - 1]} ${ano}` : `${dia}/${mes}/${ano}`;
}

/** Igual a formatarData, sem o ano. */
export const formatarDiaMes = (iso, idioma) => formatarData(iso, idioma).slice(0, -5);

/** Dia e hora no fuso da casa, com o mês por extenso: '30 de dez., 14:30' · 'Dec 30, 14:30' */
export const formatarPrazo = (instante, idioma = IDIOMA_PADRAO) =>
  new Intl.DateTimeFormat(LOCALES[idioma], {
    timeZone: FUSO_CASA, day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).format(new Date(instante));

/** '15:00' -> '15h' · '3 pm' · '15:00' */
export function formatarHora(hora, idioma = IDIOMA_PADRAO) {
  const [h, m] = hora.split(':');
  if (idioma === 'es') return hora;
  if (idioma === 'en') return `${h % 12 || 12}${m === '00' ? '' : `:${m}`} ${h < 12 ? 'am' : 'pm'}`;
  return m === '00' ? `${Number(h)}h` : `${Number(h)}h${m}`;
}
