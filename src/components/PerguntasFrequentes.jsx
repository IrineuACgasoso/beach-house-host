import { ChevronDown } from 'lucide-react';
import CabecalhoSecao from './ui/CabecalhoSecao';
import { PERGUNTAS } from '../data/conteudo';
import { linkWhatsApp } from '../services/contato';

export default function PerguntasFrequentes() {
  return (
    <section id="duvidas" className="flex flex-col gap-8">
      <CabecalhoSecao sobretitulo="Dúvidas" titulo="Perguntas frequentes" />
      <div className="divide-y divide-verde-claro rounded-3xl bg-white px-6 shadow-suave ring-1 ring-verde-casa/5">
        {PERGUNTAS.map(({ pergunta, resposta }) => (
          <details key={pergunta} className="group">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 font-semibold text-verde-casa [&::-webkit-details-marker]:hidden">
              {pergunta}
              <ChevronDown className="size-5 shrink-0 text-onda-casa transition-transform group-open:rotate-180" />
            </summary>
            <p className="pb-5 text-sm leading-relaxed text-slate-600">{resposta}</p>
          </details>
        ))}
      </div>
      <p className="text-sm text-slate-600">
        Não achou sua resposta?{' '}
        <a
          href={linkWhatsApp()}
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold text-verde-casa underline underline-offset-4"
        >
          Pergunte no WhatsApp
        </a>
      </p>
    </section>
  );
}
