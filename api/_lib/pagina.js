// api/_lib/pagina.js — páginas HTML simples servidas pela API (decisão do anfitrião e Pix do hóspede).
import { randomBytes } from 'node:crypto';
import { VERDE, AREIA } from './templateEmail.js';

/** `titulo` e `conteudo` entram como HTML: escape antes tudo o que vier do hóspede. */
export function responderPagina(res, status, titulo, conteudo, { lang = 'pt-BR', script = '' } = {}) {
  const nonce = script ? randomBytes(16).toString('base64') : null;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('X-Robots-Tag', 'noindex');
  res.setHeader(
    'Content-Security-Policy',
    [
      "default-src 'none'",
      "style-src 'unsafe-inline'",
      'img-src data:',
      ...(nonce ? [`script-src 'nonce-${nonce}'`, "connect-src 'self'"] : []),
      "form-action 'self'",
      "base-uri 'none'",
      "frame-ancestors 'none'",
    ].join('; ')
  );
  return res.status(status).send(`<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${titulo} · Casa 210</title>
<style>
  body { margin: 0; padding: 24px 16px; background: #fff2e4; color: #334155; font: 16px/1.6 system-ui, sans-serif; }
  main { max-width: 480px; margin: 0 auto; padding: 28px; background: #fff; border-radius: 24px; }
  small { color: #9A7346; font-weight: 600; }
  h1 { margin: 4px 0 16px; color: ${VERDE}; font-size: 24px; line-height: 1.25; }
  dl { margin: 0 0 24px; } dt { font-size: 13px; color: #64748b; } dd { margin: 0 0 10px; font-weight: 600; }
  button, .botao { display: block; box-sizing: border-box; width: 100%; margin-top: 10px; padding: 14px; border: 0;
    border-radius: 14px; font: inherit; font-weight: 600; text-align: center; text-decoration: none; cursor: pointer; }
  .principal { background: ${VERDE}; color: #fff; }
  .secundario { background: #fff; color: ${VERDE}; box-shadow: inset 0 0 0 1px #cbd5e1; }
  .recusar { background: #fff; color: #b91c1c; box-shadow: inset 0 0 0 1px #fecaca; }
  label { display: block; font-size: 14px; font-weight: 600; }
  input, textarea { box-sizing: border-box; width: 100%; margin-top: 6px; padding: 12px; border: 1px solid #94a3b8;
    border-radius: 12px; font: inherit; }
  textarea { font: 13px/1.5 ui-monospace, monospace; resize: none; word-break: break-all; }
  form + form { margin-top: 24px; padding-top: 14px; border-top: 1px solid #e2e8f0; }
  label + label { margin-top: 14px; }
  details { margin: 18px 0; padding: 14px; border: 1px solid #e2e8f0; border-radius: 14px; }
  summary { color: ${VERDE}; font-weight: 600; cursor: pointer; }
  .qr { display: block; width: 240px; max-width: 100%; margin: 0 auto 20px; }
  .nota { font-size: 14px; color: #64748b; }
  :focus-visible { outline: 3px solid ${AREIA}; outline-offset: 2px; }
</style>
</head>
<body><main><small>Casa 210 · Maragogi</small><h1>${titulo}</h1>${conteudo}</main>${
    nonce ? `<script nonce="${nonce}">${script}</script>` : ''
  }</body>
</html>`);
}
