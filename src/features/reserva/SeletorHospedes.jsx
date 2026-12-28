import { useId, useState } from 'react';
import { ChevronDown, Minus, Plus } from 'lucide-react';
import { CASA } from '../../../shared/casa.js';
import { descreverHospedes, formatarMoeda } from '../../../shared/precos.js';

const TIPOS = [
  { chave: 'adultos', rotulo: 'Adultos', descricao: '13 anos ou mais', minimo: 1 },
  { chave: 'criancas', rotulo: 'Crianças', descricao: 'De 2 a 12 anos', minimo: 0 },
  { chave: 'bebes', rotulo: 'Bebês', descricao: 'Menores de 2 anos', minimo: 0 },
];

function BotaoContador({ rotulo, desabilitado, onClick, children }) {
  return (
    <button
      type="button"
      aria-label={rotulo}
      disabled={desabilitado}
      onClick={onClick}
      className="grid size-9 place-items-center rounded-full text-verde-casa ring-1 ring-verde-casa/20 transition-colors hover:bg-verde-claro hover:ring-verde-casa/40 disabled:cursor-not-allowed disabled:text-slate-300 disabled:ring-slate-200 disabled:hover:bg-transparent"
    >
      {children}
    </button>
  );
}

// Linha "Hóspedes" que abre os contadores de adultos, crianças e bebês logo abaixo.
export default function SeletorHospedes({ hospedes, onChange }) {
  const [aberto, setAberto] = useState(false);
  const idPainel = useId();
  const { maxHospedes, maxBebes } = CASA.capacidade;
  const { hospedesIncluidos, valorHospedeExtra } = CASA.precos;
  const ocupados = hospedes.adultos + hospedes.criancas;

  const maximo = (chave) => (chave === 'bebes' ? maxBebes : hospedes[chave] + (maxHospedes - ocupados));
  const alterar = (chave, delta) => onChange({ ...hospedes, [chave]: hospedes[chave] + delta });

  const cobraExtra = valorHospedeExtra > 0 && hospedesIncluidos < maxHospedes;

  return (
    <div className="overflow-hidden rounded-2xl ring-1 ring-verde-casa/10">
      <button
        type="button"
        aria-expanded={aberto}
        aria-controls={idPainel}
        onClick={() => setAberto((v) => !v)}
        className={`flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors ${
          aberto ? 'bg-onda-clara/60' : 'bg-white hover:bg-areia-clara'
        }`}
      >
        <span className="flex flex-col gap-0.5">
          <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-600">Hóspedes</span>
          <span className="text-sm font-semibold text-verde-casa">{descreverHospedes(hospedes)}</span>
        </span>
        <ChevronDown className={`size-4 text-slate-400 transition-transform ${aberto ? 'rotate-180' : ''}`} />
      </button>

      {aberto && (
        <div id={idPainel} className="flex animate-fade-in flex-col gap-4 border-t border-verde-casa/10 bg-white px-4 py-4">
          {TIPOS.map(({ chave, rotulo, descricao, minimo }) => (
            <div key={chave} className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-slate-700">{rotulo}</p>
                <p className="text-xs text-slate-500">{descricao}</p>
              </div>
              <div className="flex items-center gap-3">
                <BotaoContador
                  rotulo={`Remover ${rotulo.toLowerCase()}`}
                  desabilitado={hospedes[chave] <= minimo}
                  onClick={() => alterar(chave, -1)}
                >
                  <Minus className="size-4" />
                </BotaoContador>
                <span className="w-5 text-center text-sm font-semibold tabular-nums text-verde-casa" aria-live="polite">
                  {hospedes[chave]}
                </span>
                <BotaoContador
                  rotulo={`Adicionar ${rotulo.toLowerCase()}`}
                  desabilitado={hospedes[chave] >= maximo(chave)}
                  onClick={() => alterar(chave, 1)}
                >
                  <Plus className="size-4" />
                </BotaoContador>
              </div>
            </div>
          ))}

          <p className="border-t border-verde-claro pt-3 text-xs leading-relaxed text-slate-500">
            Até {maxHospedes} hóspedes, sem contar bebês.
            {cobraExtra &&
              ` A diária inclui ${hospedesIncluidos} pessoas; a partir daí, + ${formatarMoeda(valorHospedeExtra)} por pessoa/noite.`}
          </p>
        </div>
      )}
    </div>
  );
}
