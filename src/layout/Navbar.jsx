import { useEffect, useState } from 'react';
import { CalendarDays } from 'lucide-react';
import Botao from '../ui/Botao';
import icone from '../assets/iconecasa210.png?w=128&format=webp';
import { useIdioma } from '../i18n/IdiomaContext';
import SeletorIdioma from '../i18n/SeletorIdioma';
import { LINKS_NAVEGACAO } from './navegacao';

export default function Navbar() {
  const { t } = useIdioma();
  // Quando a página rola, a barra ganha mais opacidade e sombra.
  const [rolou, setRolou] = useState(false);

  useEffect(() => {
    const aoRolar = () => setRolou(window.scrollY > 24);
    aoRolar();
    window.addEventListener('scroll', aoRolar, { passive: true });
    return () => window.removeEventListener('scroll', aoRolar);
  }, []);

  return (
    <nav className={`fixed inset-x-0 top-0 z-40 transition-all duration-300 ${rolou ? 'pt-2' : 'pt-5 sm:pt-7'}`}>
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div
          className={`flex items-center justify-between gap-2 rounded-full py-2 sm:gap-4 pl-2 pr-2 ring-1 backdrop-blur-xl transition-all duration-300 ${
            rolou
              ? 'bg-areia-clara/90 shadow-suave ring-verde-casa/10'
              : 'bg-white/65 ring-white/50'
          }`}
        >
          <a href="#topo" className="flex items-center gap-2 rounded-full sm:gap-3 sm:pr-2">
            <span className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-full bg-white ring-1 ring-verde-casa/10">
              <img src={icone} alt="" width="128" height="128" className="size-full scale-110 object-cover" />
            </span>
            {/* Em telas muito estreitas fica só o ícone (o nome continua para leitores de tela) */}
            <span className="flex flex-col whitespace-nowrap leading-none max-[374px]:sr-only">
              <span className="font-display text-lg font-semibold text-verde-casa">Casa 210</span>
              <span className="mt-1 hidden text-[10px] font-semibold uppercase tracking-[0.22em] text-areia-escura sm:block">
                Maragogi · AL
              </span>
            </span>
          </a>

          <ul className="hidden items-center gap-1 whitespace-nowrap lg:flex">
            {LINKS_NAVEGACAO.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  className="rounded-full px-4 py-2 text-sm font-medium text-verde-casa/75 transition-colors hover:bg-verde-claro hover:text-verde-casa"
                >
                  {t.nav[link.chave]}
                </a>
              </li>
            ))}
          </ul>

          <div className="flex items-center gap-1.5 sm:gap-3">
            <SeletorIdioma />
            <Botao
              tamanho="pequeno"
              href="#reservar"
              className="shadow-lg shadow-verde-casa/20"
            >
              <CalendarDays className="hidden size-4 sm:block" />
              {t.nav.reservar}
            </Botao>
          </div>
        </div>
      </div>
    </nav>
  );
}
