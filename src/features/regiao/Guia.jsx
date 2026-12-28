import { useState } from 'react';
import { Compass, Utensils } from 'lucide-react';
import CabecalhoSecao from '../../ui/CabecalhoSecao';
import { useIdioma } from '../../i18n/IdiomaContext';
import DicasLocais from './DicasLocais';
import Gastronomia from './Gastronomia';

const ABAS = [
  { id: 'DICAS', chave: 'dicas', icone: Compass },
  { id: 'GASTRONOMIA', chave: 'gastronomia', icone: Utensils },
];

export default function GuiaCasa() {
  const { guia: t } = useIdioma().t;
  const [abaAtiva, setAbaAtiva] = useState('DICAS');

  return (
    <section id="guia" className="flex flex-col gap-8">
      <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
        <CabecalhoSecao sobretitulo={t.sobretitulo} titulo={t.titulo} />

        {/* Seletor de abas */}
        <div role="tablist" className="inline-flex self-start rounded-full bg-white p-1 shadow-suave ring-1 ring-verde-casa/5 sm:self-auto">
          {ABAS.map(({ id, chave, icone: Icone }) => {
            const ativa = abaAtiva === id;
            return (
              <button
                key={id}
                role="tab"
                aria-selected={ativa}
                onClick={() => setAbaAtiva(id)}
                className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-all ${
                  ativa ? 'bg-verde-casa text-white shadow-md' : 'text-verde-casa/80 hover:text-verde-casa'
                }`}
              >
                <Icone className="size-4" />
                {t[chave]}
              </button>
            );
          })}
        </div>
      </div>

      <div key={abaAtiva} className="animate-fade-up">
        {abaAtiva === 'DICAS' && <DicasLocais onAbrirGastronomia={() => setAbaAtiva('GASTRONOMIA')} />}
        {abaAtiva === 'GASTRONOMIA' && <Gastronomia />}
      </div>
    </section>
  );
}
