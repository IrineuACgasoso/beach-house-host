import { useRef } from 'react';
import { Waves, Snowflake, Wifi, ShieldCheck, Check, X } from 'lucide-react';
import { COMODIDADES } from '../data/conteudo';

const ICONES = { lazer: Waves, conforto: Snowflake, internet: Wifi, seguranca: ShieldCheck };

const destaques = COMODIDADES.flatMap(({ icone, itens }) =>
  itens.filter((item) => item.destaque).map((item) => ({ ...item, icone }))
);
const total = COMODIDADES.reduce((soma, { itens }) => soma + itens.length, 0);

export default function Comodidades() {
  // <dialog> nativo: já cuida do foco, do Esc e de deixar o fundo inerte.
  const modalRef = useRef(null);

  const abrir = () => {
    modalRef.current.showModal();
    document.body.style.overflow = 'hidden';
  };
  const fechar = () => modalRef.current.close();
  const aoFechar = () => {
    document.body.style.overflow = '';
  };

  return (
    <div>
      <h3 className="mb-5 font-display text-xl font-medium text-verde-casa">O que o espaço oferece</h3>
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {destaques.map(({ texto, icone }) => {
          const Icone = ICONES[icone];
          return (
            <li
              key={texto}
              className="flex items-center gap-4 rounded-2xl bg-white/70 p-3.5 ring-1 ring-verde-casa/5"
            >
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-onda-clara text-onda-casa">
                <Icone className="size-5" />
              </span>
              <span className="text-sm font-medium leading-snug text-slate-700">{texto}</span>
            </li>
          );
        })}
      </ul>

      <button
        type="button"
        onClick={abrir}
        className="mt-5 rounded-full bg-white px-5 py-3 text-sm font-semibold text-verde-casa shadow-suave ring-1 ring-verde-casa/10 transition hover:ring-verde-casa/30"
      >
        Mostrar todas as {total} comodidades
      </button>

      <dialog
        ref={modalRef}
        aria-labelledby="titulo-comodidades"
        onClose={aoFechar}
        onClick={(e) => e.target === e.currentTarget && fechar()}
        className="m-auto max-h-[85dvh] w-[calc(100%-2rem)] max-w-xl overflow-hidden rounded-3xl bg-white p-0 text-slate-700 shadow-elevada backdrop:bg-verde-escuro/70"
      >
        <div className="flex max-h-[85dvh] flex-col">
          <div className="flex items-center justify-between gap-4 border-b border-verde-claro px-6 py-4">
            <h2 id="titulo-comodidades" className="font-display text-xl font-medium text-verde-casa">
              Todas as comodidades
            </h2>
            <button
              type="button"
              onClick={fechar}
              aria-label="Fechar"
              className="grid size-10 shrink-0 place-items-center rounded-full bg-verde-claro text-verde-casa transition-colors hover:bg-onda-clara"
            >
              <X className="size-5" />
            </button>
          </div>

          <div className="flex flex-col gap-7 overflow-y-auto px-6 py-6">
            {COMODIDADES.map(({ grupo, itens }) => (
              <div key={grupo}>
                <h3 className="mb-3 font-semibold text-verde-casa">{grupo}</h3>
                <ul className="flex flex-col divide-y divide-verde-claro">
                  {itens.map(({ texto }) => (
                    <li key={texto} className="flex items-start gap-3 py-2.5 text-sm">
                      <Check className="mt-0.5 size-4 shrink-0 text-onda-casa" /> {texto}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </dialog>
    </div>
  );
}
