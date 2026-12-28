import { CalendarDays, Users } from 'lucide-react';
import { isoParaBrasileiro } from '../../../shared/datas.js';
import { descreverHospedes, formatarMoeda } from '../../../shared/precos.js';
import { useReserva } from './ReservaContext';

/** Datas, hóspedes e total da estadia escolhida (formulário e tela de pedido enviado). */
export default function ResumoEstadia() {
  const { dataInicio, dataFim, hospedes, orcamento } = useReserva();
  const { noites, total } = orcamento;

  return (
    <div className="flex flex-col gap-2 rounded-2xl bg-verde-claro px-4 py-3 text-sm text-verde-casa">
      <p className="flex items-center gap-3">
        <CalendarDays className="size-4 shrink-0" />
        <span>
          <strong>{isoParaBrasileiro(dataInicio)}</strong> → <strong>{isoParaBrasileiro(dataFim)}</strong> · {noites}{' '}
          {noites === 1 ? 'noite' : 'noites'}
        </span>
      </p>
      <p className="flex items-center gap-3">
        <Users className="size-4 shrink-0" /> {descreverHospedes(hospedes)}
      </p>
      <p className="flex items-baseline justify-between gap-3 border-t border-verde-casa/10 pt-2">
        <span className="font-semibold">Total estimado</span>
        <span className="font-display text-lg font-medium tabular-nums">{formatarMoeda(total)}</span>
      </p>
    </div>
  );
}
