import { Star } from 'lucide-react';
import CabecalhoSecao from './ui/CabecalhoSecao';
import { AVALIACOES } from '../data/conteudo';

export default function Avaliacoes() {
  if (AVALIACOES.length === 0) return null;

  return (
    <section id="avaliacoes" className="flex flex-col gap-8">
      <CabecalhoSecao sobretitulo="Avaliações" titulo="Quem já ficou na casa" />
      <ul className="grid gap-4 sm:grid-cols-2">
        {AVALIACOES.map(({ autor, data, origem, nota, texto }) => (
          <li key={`${autor}-${data}`} className="flex flex-col gap-3 rounded-3xl bg-white p-6 shadow-suave ring-1 ring-verde-casa/5">
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-verde-casa">
              <Star className="size-4 fill-areia-casa text-areia-casa" />
              {nota.toLocaleString('pt-BR')}
              <span className="sr-only">de 5</span>
            </span>
            <blockquote className="text-sm leading-relaxed text-slate-600">{texto}</blockquote>
            <p className="mt-auto text-xs text-slate-500">
              <span className="font-semibold text-verde-casa">{autor}</span> · {data} · via {origem}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
