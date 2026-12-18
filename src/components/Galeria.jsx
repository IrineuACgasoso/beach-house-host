import { useCallback, useEffect, useRef, useState } from 'react';
import { X, ChevronLeft, ChevronRight, Images } from 'lucide-react';
import CabecalhoSecao from './ui/CabecalhoSecao';

import quarto1Pic from '../assets/galeria/quarto1.png';
import quarto2Pic from '../assets/galeria/quarto2.png';
import quarto3Pic from '../assets/galeria/quarto3.png';
import suitePic from '../assets/galeria/suite.png';
import kitnetPic from '../assets/galeria/kitnet.jpg';
import churrasqueiraPic from '../assets/galeria/churrasqueira.png';
import poolPic from '../assets/galeria/pool.jpg';
import quintal1Pic from '../assets/galeria/quintal1.jpg';
import quintal2Pic from '../assets/galeria/quintal2.jpg';
import upperviewPic from '../assets/galeria/upperview.png';
import varandaPic from '../assets/galeria/varanda.png';

// A primeira foto é a de destaque no mosaico.
const FOTOS = [
  { src: poolPic, legenda: 'Piscina privativa' },
  { src: varandaPic, legenda: 'Varanda' },
  { src: churrasqueiraPic, legenda: 'Espaço gourmet' },
  { src: suitePic, legenda: 'Suíte' },
  { src: upperviewPic, legenda: 'Vista aérea' },
  { src: quarto1Pic, legenda: 'Quarto 1' },
  { src: quarto2Pic, legenda: 'Quarto 2' },
  { src: quarto3Pic, legenda: 'Quarto 3' },
  { src: kitnetPic, legenda: 'Kitnet' },
  { src: quintal1Pic, legenda: 'Quintal' },
  { src: quintal2Pic, legenda: 'Quintal' },
];

// Quantas fotos aparecem no mosaico do desktop (o restante fica no lightbox).
const FOTOS_NO_MOSAICO = 5;

export default function Galeria() {
  // null = lightbox fechado; número = índice da foto aberta.
  const [fotoExpandida, setFotoExpandida] = useState(null);
  const miniaturasRef = useRef(null);

  const fecharGaleria = useCallback(() => setFotoExpandida(null), []);
  const fotoAnterior = useCallback(
    () => setFotoExpandida((atual) => (atual === 0 ? FOTOS.length - 1 : atual - 1)),
    []
  );
  const proximaFoto = useCallback(
    () => setFotoExpandida((atual) => (atual === FOTOS.length - 1 ? 0 : atual + 1)),
    []
  );

  const aberta = fotoExpandida !== null;

  // Teclado (Esc / setas) e trava de rolagem do fundo enquanto o lightbox está aberto.
  useEffect(() => {
    if (!aberta) return;
    const aoTeclar = (e) => {
      if (e.key === 'Escape') fecharGaleria();
      if (e.key === 'ArrowLeft') fotoAnterior();
      if (e.key === 'ArrowRight') proximaFoto();
    };
    const overflowOriginal = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', aoTeclar);
    return () => {
      document.body.style.overflow = overflowOriginal;
      window.removeEventListener('keydown', aoTeclar);
    };
  }, [aberta, fecharGaleria, fotoAnterior, proximaFoto]);

  // Mantém a miniatura ativa visível.
  useEffect(() => {
    if (!aberta) return;
    miniaturasRef.current
      ?.querySelector(`[data-indice="${fotoExpandida}"]`)
      ?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  }, [aberta, fotoExpandida]);

  const restantes = FOTOS.length - FOTOS_NO_MOSAICO;

  return (
    <section id="espaco" className="mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-28">
      <div className="mb-10 flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
        <CabecalhoSecao
          sobretitulo="Galeria"
          titulo="Conheça o espaço"
          descricao="Ambientes amplos, ventilados e cheios de luz natural — pensados para reunir a família e os amigos."
        />
        <button
          onClick={() => setFotoExpandida(0)}
          className="inline-flex shrink-0 items-center gap-2 self-start rounded-full bg-white px-5 py-3 text-sm font-semibold text-verde-casa shadow-suave ring-1 ring-verde-casa/10 transition hover:ring-verde-casa/30 sm:self-auto"
        >
          <Images className="size-4" />
          Ver todas as {FOTOS.length} fotos
        </button>
      </div>

      {/* Mobile: carrossel horizontal com todas as fotos */}
      <div className="no-scrollbar -mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 md:hidden">
        {FOTOS.map((foto, index) => (
          <button
            key={index}
            onClick={() => setFotoExpandida(index)}
            className="relative aspect-[4/5] w-[78%] shrink-0 snap-center overflow-hidden rounded-3xl"
          >
            <img src={foto.src} alt={foto.legenda} loading="lazy" className="size-full object-cover" />
            <span className="absolute bottom-3 left-3 rounded-full bg-black/40 px-3 py-1 text-xs font-medium text-white backdrop-blur-md">
              {foto.legenda}
            </span>
          </button>
        ))}
      </div>

      {/* Desktop: mosaico (1 grande + 4 menores) */}
      <div className="hidden h-[520px] grid-cols-4 grid-rows-2 gap-4 md:grid lg:h-[580px]">
        {FOTOS.slice(0, FOTOS_NO_MOSAICO).map((foto, index) => {
          const ultima = index === FOTOS_NO_MOSAICO - 1;
          return (
            <button
              key={index}
              onClick={() => setFotoExpandida(index)}
              className={`group relative overflow-hidden rounded-3xl ${index === 0 ? 'col-span-2 row-span-2' : ''}`}
            >
              <img
                src={foto.src}
                alt={foto.legenda}
                loading="lazy"
                className="size-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-linear-to-t from-black/45 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
              <span className="absolute bottom-4 left-4 translate-y-2 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-verde-casa opacity-0 backdrop-blur transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
                {foto.legenda}
              </span>

              {ultima && restantes > 0 && (
                <div className="absolute inset-0 grid place-items-center bg-verde-escuro/55 backdrop-blur-[2px] transition-colors group-hover:bg-verde-escuro/65">
                  <span className="flex flex-col items-center text-white">
                    <span className="font-display text-4xl font-medium">+{restantes}</span>
                    <span className="text-sm font-medium text-white/80">fotos</span>
                  </span>
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* LIGHTBOX */}
      {aberta && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Galeria de fotos"
          className="fixed inset-0 z-50 flex animate-fade-in flex-col bg-verde-escuro/95 backdrop-blur-md"
          onClick={fecharGaleria}
        >
          {/* Barra superior */}
          <div className="flex items-center justify-between px-5 py-4 text-white sm:px-8">
            <div className="flex items-center gap-3">
              <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold tabular-nums">
                {fotoExpandida + 1} / {FOTOS.length}
              </span>
              <span className="font-display text-lg">{FOTOS[fotoExpandida].legenda}</span>
            </div>
            <button
              onClick={fecharGaleria}
              className="grid size-11 place-items-center rounded-full bg-white/10 transition-colors hover:bg-white/20"
              aria-label="Fechar galeria"
            >
              <X className="size-5" />
            </button>
          </div>

          {/* Foto em destaque */}
          <div className="relative flex min-h-0 flex-1 items-center justify-center px-4 sm:px-20">
            <img
              key={fotoExpandida}
              src={FOTOS[fotoExpandida].src}
              alt={FOTOS[fotoExpandida].legenda}
              className="max-h-full max-w-full animate-scale-in rounded-2xl object-contain shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            />

            <button
              onClick={(e) => { e.stopPropagation(); fotoAnterior(); }}
              className="absolute left-3 grid size-12 place-items-center rounded-full bg-white/10 text-white backdrop-blur transition-colors hover:bg-areia-casa hover:text-verde-escuro sm:left-6"
              aria-label="Foto anterior"
            >
              <ChevronLeft className="size-6" />
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); proximaFoto(); }}
              className="absolute right-3 grid size-12 place-items-center rounded-full bg-white/10 text-white backdrop-blur transition-colors hover:bg-areia-casa hover:text-verde-escuro sm:right-6"
              aria-label="Próxima foto"
            >
              <ChevronRight className="size-6" />
            </button>
          </div>

          {/* Miniaturas */}
          <div
            ref={miniaturasRef}
            className="no-scrollbar flex gap-2 overflow-x-auto px-5 py-5 sm:justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            {FOTOS.map((foto, index) => (
              <button
                key={index}
                data-indice={index}
                onClick={() => setFotoExpandida(index)}
                aria-label={`Ver ${foto.legenda}`}
                className={`h-14 w-20 shrink-0 overflow-hidden rounded-xl transition-all ${
                  index === fotoExpandida
                    ? 'opacity-100 ring-2 ring-areia-casa ring-offset-2 ring-offset-verde-escuro'
                    : 'opacity-45 hover:opacity-80'
                }`}
              >
                <img src={foto.src} alt="" className="size-full object-cover" />
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
