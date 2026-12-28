// api/_lib/turnstile.js — verificação anti-robô (Cloudflare Turnstile).
// Sem TURNSTILE_SECRET_KEY a verificação fica desligada.
const URL_VERIFICACAO = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

/** @returns {Promise<boolean>} false = token ausente/inválido. Lança erro se a Cloudflare não responder. */
export async function verificarTurnstile(token, ip) {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return true;
  if (typeof token !== 'string' || !token || token.length > 2048) return false;

  const resposta = await fetch(URL_VERIFICACAO, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ secret, response: token, ...(ip ? { remoteip: ip } : {}) }),
    signal: AbortSignal.timeout(5000),
  });
  const resultado = await resposta.json();
  if (!resultado.success) console.warn('🤖 Turnstile recusou:', resultado['error-codes']);
  return resultado.success === true;
}
