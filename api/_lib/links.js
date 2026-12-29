// api/_lib/links.js — links assinados: "confirmar / recusar" (anfitrião) e pagamento do sinal (hóspede).
import { createHmac, timingSafeEqual } from 'node:crypto';

const segredo = () => {
  const valor = process.env.RESERVA_SECRET || '';
  return valor.length >= 32 ? valor : null;
};

/** Endereço público do site. Nunca usamos o cabeçalho Host, que o visitante controla. */
function urlDoSite() {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/+$/, '');
  const dominio = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return dominio ? `https://${dominio}` : null;
}

/** A finalidade entra na assinatura: o link de pagamento do hóspede não serve para decidir sobre o pedido. */
export function assinar(id, finalidade = 'solicitacao') {
  const chave = segredo();
  return chave ? createHmac('sha256', chave).update(`${finalidade}:${id}`).digest('hex') : null;
}

export function assinaturaValida(id, assinatura, finalidade) {
  const esperada = assinar(id, finalidade);
  if (!esperada || typeof id !== 'string' || typeof assinatura !== 'string') return false;
  const [a, b] = [Buffer.from(esperada), Buffer.from(assinatura)];
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Link assinado, ou null se RESERVA_SECRET / o endereço do site não estiverem configurados. */
function link(id, finalidade) {
  const site = urlDoSite();
  const assinatura = id ? assinar(id, finalidade) : null;
  if (!site || !assinatura) return null;
  return `${site}/api/${finalidade}?${new URLSearchParams({ id, t: assinatura })}`;
}

/** Página do anfitrião para decidir sobre o pedido. */
export const linkDecisao = (id) => link(id, 'solicitacao');
/** Página do hóspede para pagar o sinal. */
export const linkSinal = (id) => link(id, 'sinal');
