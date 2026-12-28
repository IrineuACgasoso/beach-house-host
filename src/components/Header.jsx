// src/components/Header.jsx — Hero com a foto de Maragogi, chamada principal e a logo.

import { ArrowRight, MapPin, Users, BedDouble, Waves } from 'lucide-react';
import logoPng from '../assets/headerLogo.png?w=1040&format=webp';
// Maior imagem da primeira tela: vite/seo.js pré-carrega este arquivo no index.html.
import backgroundMaragogi from '../assets/maragogi-bg.jpeg?format=webp&quality=75';

const destaques = [
  { icone: Users, valor: '10', rotulo: 'hóspedes' },
  { icone: BedDouble, valor: '5', rotulo: 'quartos' },
  { icone: Waves, valor: '100 m', rotulo: 'da praia' },
];

export default function Header() {
  return (
    <header id="topo" className="px-2 pt-2 sm:px-4 sm:pt-4">
      <div className="relative isolate flex h-[92svh] min-h-[600px] max-h-[900px] overflow-hidden rounded-[2rem] sm:rounded-[2.5rem]">
        {/* Foto de fundo com um leve zoom de entrada */}
        <img
          src={backgroundMaragogi}
          alt="Vista aérea do mar azul-turquesa de Maragogi"
          fetchPriority="high"
          className="absolute inset-0 -z-20 size-full object-cover motion-safe:animate-ken-burns"
        />
        {/* Gradientes para dar leitura ao texto */}
        <div className="absolute inset-0 -z-10 bg-linear-to-t from-verde-escuro/90 via-verde-escuro/30 to-verde-escuro/5" />
        <div className="absolute inset-0 -z-10 hidden bg-linear-to-r from-verde-escuro/45 via-transparent to-transparent lg:block" />

        <div className="mx-auto flex w-full max-w-7xl flex-col justify-end px-5 pb-8 sm:px-10 sm:pb-12">
          <div className="grid items-end gap-10 lg:grid-cols-12">
            {/* Texto principal */}
            <div className="lg:col-span-7">
              <span className="inline-flex animate-fade-up items-center gap-2 rounded-full bg-white/15 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-white ring-1 ring-white/25 backdrop-blur-md">
                <MapPin className="size-3.5 text-areia-casa" />
                Maragogi · Alagoas
              </span>

              <h1 className="mt-5 animate-fade-up font-display text-[2.6rem] font-medium leading-[1.02] tracking-tight text-white text-balance [animation-delay:100ms] sm:text-6xl lg:text-7xl">
                Sua casa de praia no <em className="font-normal italic text-areia-casa">Caribe brasileiro</em>
              </h1>

              <p className="mt-5 max-w-xl animate-fade-up text-base leading-relaxed text-white/85 [animation-delay:200ms] sm:text-lg">
                Piscina privativa, espaço gourmet e conforto para toda a família — a poucos passos do mar
                calmo e cristalino de Maragogi.
              </p>

              <div className="mt-8 flex animate-fade-up flex-wrap gap-3 [animation-delay:300ms]">
                <a
                  href="#reservar"
                  className="group inline-flex items-center gap-2 rounded-full bg-areia-casa px-6 py-3.5 text-sm font-semibold text-verde-escuro shadow-xl shadow-black/20 transition-colors hover:bg-white"
                >
                  Ver disponibilidade
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
                </a>
                <a
                  href="#espaco"
                  className="inline-flex items-center gap-2 rounded-full bg-white/10 px-6 py-3.5 text-sm font-semibold text-white ring-1 ring-white/30 backdrop-blur-md transition-colors hover:bg-white/20"
                >
                  Conhecer o espaço
                </a>
              </div>

              {/* Destaques rápidos */}
              <ul className="mt-10 flex animate-fade-up gap-x-6 gap-y-4 border-t sm:gap-x-8 border-white/15 pt-6 [animation-delay:400ms]">
                {destaques.map(({ icone: Icone, valor, rotulo }) => (
                  <li key={rotulo} className="flex items-center gap-3">
                    <span className="hidden size-10 place-items-center rounded-full bg-white/10 ring-1 ring-white/20 sm:grid">
                      <Icone className="size-[18px] text-areia-casa" />
                    </span>
                    <div className="leading-tight">
                      <p className="font-display text-xl font-semibold text-white">{valor}</p>
                      <p className="text-xs text-white/70">{rotulo}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            {/* Logo em cartão de vidro (desktop) */}
            <div className="hidden justify-end lg:col-span-5 lg:flex">
              <div className="w-full max-w-sm animate-scale-in rounded-[2rem] bg-white/75 p-3 shadow-2xl shadow-black/25 ring-1 ring-white/60 backdrop-blur-xl [animation-delay:350ms]">
                <div className="aspect-[3/2] overflow-hidden rounded-3xl">
                  <img
                    src={logoPng}
                    alt="Logo Casa 210 Beach House Maragogi"
                    loading="lazy"
                    className="size-full scale-[1.45] object-contain"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
