import { dataParaIso } from '../../../shared/datas.js';
import { useIdioma } from '../../i18n/IdiomaContext';

// Caixa estilo "Chegada | Saída" — sempre visível, com placeholders antes da seleção.
export default function CheckInOut({ dataInicio, dataFim }) {
  const { t: { reserva: t }, data } = useIdioma();
  const campos = [
    { rotulo: t.checkIn, data: dataInicio, vazio: t.adicionarData, ativo: !dataInicio },
    { rotulo: t.checkOut, data: dataFim, vazio: dataInicio ? t.escolhaSaida : t.adicionarData, ativo: dataInicio && !dataFim },
  ];

  return (
    <div className="grid grid-cols-2 overflow-hidden rounded-2xl ring-1 ring-verde-casa/10">
      {campos.map((campo, index) => (
        <div
          key={campo.rotulo}
          className={`flex flex-col gap-0.5 px-4 py-3 transition-colors ${index === 1 ? 'border-l border-verde-casa/10' : ''} ${
            campo.ativo ? 'bg-onda-clara/60' : 'bg-white'
          }`}
        >
          <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-600">{campo.rotulo}</span>
          <span className={`text-sm font-semibold ${campo.data ? 'text-verde-casa' : 'text-slate-600'}`}>
            {campo.data ? data(dataParaIso(campo.data)) : campo.vazio}
          </span>
        </div>
      ))}
    </div>
  );
}
