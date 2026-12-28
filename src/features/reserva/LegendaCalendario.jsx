import { useIdioma } from '../../i18n/IdiomaContext';

export default function LegendaCalendario() {
  const { legenda: t } = useIdioma().t.reserva;
  return (
    <div className="flex flex-wrap justify-center gap-x-5 gap-y-2 border-t border-verde-claro pt-4 text-xs font-medium text-slate-500">
      <div className="flex items-center gap-2">
        <span className="size-3.5 rounded-md bg-white ring-1 ring-slate-300" />
        {t.livre}
      </div>
      <div className="flex items-center gap-2">
        <span className="legenda-reservado size-3.5 rounded-md ring-1 ring-slate-200" />
        {t.reservado}
      </div>
      <div className="flex items-center gap-2">
        <span className="size-3.5 rounded-md bg-verde-casa" />
        {t.selecao}
      </div>
      <div className="flex items-center gap-2">
        <span className="size-3.5 rounded-md ring-2 ring-inset ring-areia-casa" />
        {t.hoje}
      </div>
      <div className="flex items-center gap-2">
        <span className="text-[10px] font-semibold text-areia-escura">R$</span>
        {t.diaria}
      </div>
    </div>
  );
}
