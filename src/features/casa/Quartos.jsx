import { BedDouble, Bath, Plus } from 'lucide-react';
import CabecalhoSecao from '../../ui/CabecalhoSecao';
import Cartao from '../../ui/Cartao';
import Foto from '../../ui/Foto';
import { useIdioma } from '../../i18n/IdiomaContext';
import { FOTOS_POR_ID } from '../../data/fotos';

export default function Quartos() {
  const { t: { quartos: t }, conteudo: { QUARTOS } } = useIdioma();

  return (
    <section id="quartos" className="flex flex-col gap-8">
      <CabecalhoSecao sobretitulo={t.sobretitulo} titulo={t.titulo} />

      {/* Celular: carrossel; telas maiores: grade */}
      <ul className="no-scrollbar -mx-5 flex snap-x snap-mandatory scroll-px-5 gap-3 overflow-x-auto px-5 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-4 sm:overflow-visible sm:px-0 sm:pb-0">
        {QUARTOS.map(({ nome, foto, camas, suite, extra }, indice) => (
          <Cartao as="li"
            key={nome}
            className="w-[78%] shrink-0 snap-start overflow-hidden sm:w-auto sm:first:col-span-2"
          >
            <Foto
              foto={FOTOS_POR_ID[foto]}
              alt={`${nome}: ${camas.join(t.juntar)}`}
              sizes={
                indice === 0
                  ? '(min-width: 1024px) 700px, (min-width: 640px) 100vw, 78vw'
                  : '(min-width: 1024px) 350px, (min-width: 640px) 50vw, 78vw'
              }
              className="aspect-[4/3] w-full object-cover sm:aspect-[16/10]"
            />
            <div className="flex flex-col gap-2 p-5">
              <h3 className="font-semibold text-verde-casa">{nome}</h3>
              <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-sm text-slate-600">
                {camas.map((cama) => (
                  <li key={cama} className="inline-flex items-center gap-1.5">
                    <BedDouble className="size-4 text-onda-casa" /> {cama}
                  </li>
                ))}
                {suite && (
                  <li className="inline-flex items-center gap-1.5">
                    <Bath className="size-4 text-onda-casa" /> {t.banheiro}
                  </li>
                )}
                {extra && (
                  <li className="inline-flex items-center gap-1.5">
                    <Plus className="size-4 text-onda-casa" /> {extra}
                  </li>
                )}
              </ul>
            </div>
          </Cartao>
        ))}
      </ul>
    </section>
  );
}
