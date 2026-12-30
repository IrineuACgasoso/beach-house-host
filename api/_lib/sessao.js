// api/_lib/sessao.js — entrada no painel da casa: uma senha (ADMIN_SENHA) e um cookie assinado.
import { createHmac, timingSafeEqual } from 'node:crypto';

const COOKIE = 'casa210_admin';
const DURACAO_S = 30 * 24 * 60 * 60;

/** A chave da sessão depende da senha: trocar ADMIN_SENHA desconecta todos os aparelhos. */
function chaveDaSessao() {
  const { ADMIN_SENHA: senha = '', RESERVA_SECRET: segredo = '' } = process.env;
  if (senha.length < 12 || segredo.length < 32) return null;
  return createHmac('sha256', segredo).update(`admin:${senha}`).digest();
}

export const painelConfigurado = () => chaveDaSessao() !== null;

const resumo = (chave, texto) => createHmac('sha256', chave).update(texto).digest('hex');
const iguais = (a, b) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

export function senhaCorreta(senha) {
  const chave = chaveDaSessao();
  if (!chave || typeof senha !== 'string') return false;
  return iguais(resumo(chave, senha), resumo(chave, process.env.ADMIN_SENHA));
}

// HttpOnly: scripts da página não leem o cookie. SameSite=Strict: outros sites não conseguem usá-lo.
const cookie = (valor, segundos) =>
  `${COOKIE}=${valor}; Max-Age=${segundos}; Path=/api/admin; HttpOnly; Secure; SameSite=Strict`;

export function cookieDeEntrada(agora = Date.now()) {
  const validade = String(Math.floor(agora / 1000) + DURACAO_S);
  return cookie(`${validade}.${resumo(chaveDaSessao(), validade)}`, DURACAO_S);
}

export const cookieDeSaida = () => cookie('', 0);

export function sessaoValida(req, agora = Date.now()) {
  const chave = chaveDaSessao();
  const [, valor] = String(req.headers?.cookie ?? '').match(new RegExp(`(?:^|;\\s*)${COOKIE}=([^;]*)`)) ?? [];
  if (!chave || !valor) return false;
  const [validade, assinatura = ''] = valor.split('.');
  return /^\d+$/.test(validade) && /^[0-9a-f]{64}$/.test(assinatura)
    && iguais(assinatura, resumo(chave, validade)) && Number(validade) * 1000 > agora;
}
