// src/services/turnstile.js — verificação anti-robô da Cloudflare.
// Sem VITE_TURNSTILE_SITE_KEY o widget não aparece (e nada é baixado da Cloudflare).
export const CHAVE_TURNSTILE = import.meta.env.VITE_TURNSTILE_SITE_KEY || null;

const URL_SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
let carregamento = null;

export function carregarTurnstile() {
  carregamento ??= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = URL_SCRIPT;
    script.async = true;
    script.onload = () => resolve(window.turnstile);
    script.onerror = () => {
      script.remove();
      carregamento = null; // permite tentar de novo
      reject(new Error('Turnstile não carregou'));
    };
    document.head.append(script);
  });
  return carregamento;
}
