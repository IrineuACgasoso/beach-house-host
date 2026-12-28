import { Star } from 'lucide-react';
import CabecalhoSecao from '../../ui/CabecalhoSecao';
import Cartao from '../../ui/Cartao';
import { useIdioma } from '../../i18n/IdiomaContext';

export default function Avaliacoes() {
  const { t, locale, conteudo: { AVALIACOES } } = useIdioma();
  if (AVALIACOES.length === 0) return null;

  return (
    <section id="avaliacoes" className="flex flex-col gap-8">
      <CabecalhoSecao sobretitulo={t.avaliacoes.sobretitulo} titulo={t.avaliacoes.titulo} />
      <ul className="grid gap-4 sm:grid-cols-2">
        {AVALIACOES.map(({ autor, data, origem, nota, texto }) => (
          <Cartao as="li" key={`${autor}-${data}`} className="flex flex-col gap-3 p-6">
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-verde-casa">
              <Star className="size-4 fill-areia-casa text-areia-casa" />
              {nota.toLocaleString(locale)}
              <span className="sr-only">{t.avaliacoes.de5}</span>
            </span>
            <blockquote className="text-sm leading-relaxed text-slate-600">{texto}</blockquote>
            <p className="mt-auto text-xs text-slate-500">
              <span className="font-semibold text-verde-casa">{autor}</span> · {data} · {t.avaliacoes.via} {origem}
            </p>
          </Cartao>
        ))}
      </ul>
    </section>
  );
}
