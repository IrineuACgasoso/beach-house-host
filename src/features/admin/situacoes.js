import { contarNoites, somarDias } from '../../../shared/datas.js';
import { formatarData } from '../../../shared/idiomas.js';

/** Nome e cores de cada tipo de item. `dia` pinta o calendário (Painel.css). */
export const SITUACOES = {
  pendente: { rotulo: 'Esperando você', etiqueta: 'bg-amber-100 text-amber-900', dia: 'dia-pendente' },
  aguardando_sinal: { rotulo: 'Aguardando sinal', etiqueta: 'bg-sky-100 text-sky-900', dia: 'dia-pendente' },
  confirmada: { rotulo: 'Confirmada', etiqueta: 'bg-verde-claro text-verde-casa', dia: 'dia-confirmada' },
  manual: { rotulo: 'Criada na agenda', etiqueta: 'bg-onda-clara text-onda-escura', dia: 'dia-confirmada' },
  bloqueio: { rotulo: 'Bloqueio', etiqueta: 'bg-slate-100 text-slate-600', dia: 'dia-bloqueado' },
};

/** { 'AAAA-MM-DD': item } para cada noite ocupada. */
export function noitesPorDia(itens) {
  const dias = {};
  for (const item of itens) {
    for (let dia = item.dataInicio; dia < item.dataFim; dia = somarDias(dia, 1)) dias[dia] ??= item;
  }
  return dias;
}

export const ultimaNoite = (item) => somarDias(item.dataFim, -1);

export function textoNoites({ dataInicio, dataFim }) {
  const n = contarNoites(dataInicio, dataFim);
  return `${n} ${n === 1 ? 'noite' : 'noites'}`;
}

/** Bloqueio mostra os dias fechados: '10/01/2027' ou '10/01/2027 a 12/01/2027'. */
export function textoBloqueio(item) {
  const fim = ultimaNoite(item);
  return item.dataInicio === fim ? formatarData(fim) : `${formatarData(item.dataInicio)} a ${formatarData(fim)}`;
}

/** 'Hoje', 'Amanhã', 'Em 5 dias' ou 'Na casa agora'. */
export function quando(item, hoje) {
  if (item.dataFim === hoje) return 'Sai hoje';
  if (item.dataInicio < hoje) return 'Na casa agora';
  const dias = contarNoites(hoje, item.dataInicio);
  return dias === 0 ? 'Chega hoje' : dias === 1 ? 'Chega amanhã' : `Em ${dias} dias`;
}
