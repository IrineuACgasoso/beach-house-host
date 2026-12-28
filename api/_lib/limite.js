// api/_lib/limite.js
// Limite de pedidos por IP, em memória. É uma primeira barreira: cada instância da função conta
// sozinha e zera ao reiniciar. O limite de verdade fica no Firewall da Vercel (ver docs/PLANO.md).
const JANELA_MS = 10 * 60 * 1000;
const MAXIMO = 8;
const MAX_IPS = 5000; // evita crescer sem fim

const acessos = new Map();

/** IP informado pela própria Vercel (o visitante não consegue forjar). */
export const ipDaRequisicao = (req) => req.headers?.['x-real-ip'] || null;

/** Registra a tentativa e devolve true se o IP passou do limite. */
export function passouDoLimite(ip, agora = Date.now()) {
  if (!ip) return false;
  const recentes = (acessos.get(ip) || []).filter((t) => agora - t < JANELA_MS);
  if (recentes.length >= MAXIMO) return true;
  recentes.push(agora);
  acessos.delete(ip); // reinsere no fim: o primeiro da lista é sempre o mais antigo
  acessos.set(ip, recentes);
  if (acessos.size > MAX_IPS) acessos.delete(acessos.keys().next().value);
  return false;
}
