// api/_lib/links.js — links assinados "confirmar / recusar" do e-mail do anfitrião.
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

export function assinar(id) {
  const chave = segredo();
  return chave ? createHmac('sha256', chave).update(`solicitacao:${id}`).digest('hex') : null;
}

export function assinaturaValida(id, assinatura) {
  const esperada = assinar(id);
  if (!esperada || typeof id !== 'string' || typeof assinatura !== 'string') return false;
  const [a, b] = [Buffer.from(esperada), Buffer.from(assinatura)];
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Link da página de decisão, ou null se RESERVA_SECRET / o endereço do site não estiverem configurados. */
export function linkDecisao(id) {
  const site = urlDoSite();
  const assinatura = id ? assinar(id) : null;
  if (!site || !assinatura) return null;
  return `${site}/api/solicitacao?${new URLSearchParams({ id, t: assinatura })}`;
}
