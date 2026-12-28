// api/_lib/email.js — envio pelo Resend.
const REMETENTE_TESTE = 'Casa 210 <onboarding@resend.dev>';

/**
 * O remetente de teste do Resend só entrega para o dono da conta. Para escrever ao hóspede é
 * preciso verificar um domínio e definir RESEND_FROM_EMAIL (ex.: 'Casa 210 <reservas@seudominio.com>').
 */
export const podeEscreverAoHospede = () => Boolean(process.env.RESEND_API_KEY && process.env.RESEND_FROM_EMAIL);

export async function enviarEmail({ para, assunto, html, responderPara }) {
  const resposta = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: process.env.RESEND_FROM_EMAIL || REMETENTE_TESTE,
      to: [para],
      ...(responderPara ? { reply_to: responderPara } : {}),
      subject: assunto,
      html,
    }),
  });
  if (!resposta.ok) throw new Error(`Resend respondeu ${resposta.status}: ${await resposta.text()}`);
}
