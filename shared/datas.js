// shared/datas.js
// Regras de data usadas pelo front (calendário) e pelo back (API).
// Todas as datas de calendário trafegam como strings 'AAAA-MM-DD' — comparáveis
// lexicograficamente e imunes a problemas de fuso horário.

export const FUSO_CASA = 'America/Maceio';

// Até quantos dias à frente aceitamos pedidos (e buscamos a agenda).
export const JANELA_RESERVA_DIAS = 540;

// Limite de noites por pedido.
export const MAX_NOITES = 60;

const REGEX_ISO = /^(\d{4})-(\d{2})-(\d{2})$/;

/** true se for uma string 'AAAA-MM-DD' que representa um dia real do calendário. */
export function isoValida(valor) {
  if (typeof valor !== 'string') return false;
  const m = REGEX_ISO.exec(valor);
  if (!m) return false;
  const [ano, mes, dia] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const d = new Date(Date.UTC(ano, mes - 1, dia));
  return d.getUTCFullYear() === ano && d.getUTCMonth() === mes - 1 && d.getUTCDate() === dia;
}

/** Date (horário local) -> 'AAAA-MM-DD'. */
export function dataParaIso(date) {
  const ano = date.getFullYear();
  const mes = String(date.getMonth() + 1).padStart(2, '0');
  const dia = String(date.getDate()).padStart(2, '0');
  return `${ano}-${mes}-${dia}`;
}

/** 'AAAA-MM-DD' -> Date à meia-noite local. */
export function isoParaData(iso) {
  const [ano, mes, dia] = iso.split('-').map(Number);
  return new Date(ano, mes - 1, dia);
}

/** Data de hoje no fuso da casa (o servidor da Vercel roda em UTC). */
export function hojeIso(fuso = FUSO_CASA, agora = new Date()) {
  // en-CA formata como AAAA-MM-DD
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: fuso,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(agora);
}

/** Soma (ou subtrai) dias de uma data ISO. */
export function somarDias(iso, dias) {
  const [ano, mes, dia] = iso.split('-').map(Number);
  const d = new Date(Date.UTC(ano, mes - 1, dia + dias));
  return d.toISOString().slice(0, 10);
}

/** Número de noites entre check-in e check-out. */
export function contarNoites(inicioIso, fimIso) {
  const [a1, m1, d1] = inicioIso.split('-').map(Number);
  const [a2, m2, d2] = fimIso.split('-').map(Number);
  return Math.round((Date.UTC(a2, m2 - 1, d2) - Date.UTC(a1, m1 - 1, d1)) / 86_400_000);
}

/** 'AAAA-MM-DD' -> 'DD/MM/AAAA'. */
export function isoParaBrasileiro(iso) {
  const [ano, mes, dia] = iso.split('-');
  return `${dia}/${mes}/${ano}`;
}

/**
 * Converte eventos do Google Agenda na lista ordenada de NOITES ocupadas.
 * - Evento de dia inteiro: o Google usa fim exclusivo, então ocupa [início, fim).
 *   Assim o dia de check-out de uma reserva fica livre para o próximo check-in.
 * - Evento com horário: ocupa do dia de início ao dia de fim, inclusive.
 * - Eventos cancelados ou marcados como "Disponível" (transparent) são ignorados.
 */
export function eventosParaDatasOcupadas(eventos = []) {
  const ocupadas = new Set();

  for (const evento of eventos) {
    if (!evento?.start || !evento?.end) continue;
    if (evento.status === 'cancelled' || evento.transparency === 'transparent') continue;

    const diaInteiro = Boolean(evento.start.date);
    const inicio = (evento.start.date || evento.start.dateTime || '').slice(0, 10);
    const fim = (evento.end.date || evento.end.dateTime || '').slice(0, 10);
    if (!isoValida(inicio) || !isoValida(fim)) continue;

    let atual = inicio;
    while (atual < fim) {
      ocupadas.add(atual);
      atual = somarDias(atual, 1);
    }
    if (!diaInteiro) ocupadas.add(fim);
  }

  return [...ocupadas].sort();
}

/** true se alguma noite entre check-in (inclusive) e check-out (exclusive) estiver ocupada. */
export function intervaloConflita(inicioIso, fimIso, ocupadas) {
  return ocupadas.some((dia) => dia >= inicioIso && dia < fimIso);
}

/**
 * Primeira noite ocupada depois do check-in. É o check-out mais distante possível:
 * o hóspede pode sair exatamente nesse dia (dia de virada), mas não depois.
 */
export function primeiraOcupadaApos(inicioIso, ocupadas) {
  let menor = null;
  for (const dia of ocupadas) {
    if (dia > inicioIso && (menor === null || dia < menor)) menor = dia;
  }
  return menor;
}
