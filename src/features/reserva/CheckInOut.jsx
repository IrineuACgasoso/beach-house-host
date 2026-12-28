import { dataParaIso, isoParaBrasileiro } from '../../../shared/datas.js';

// Caixa estilo "Chegada | Saída" — sempre visível, com placeholders antes da seleção.
export default function CheckInOut({ dataInicio, dataFim }) {
  const campos = [
    { rotulo: 'Check-in', data: dataInicio, vazio: 'Adicionar data', ativo: !dataInicio },
    { rotulo: 'Check-out', data: dataFim, vazio: dataInicio ? 'Escolha a saída' : 'Adicionar data', ativo: dataInicio && !dataFim },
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
            {campo.data ? isoParaBrasileiro(dataParaIso(campo.data)) : campo.vazio}
          </span>
        </div>
      ))}
    </div>
  );
}
