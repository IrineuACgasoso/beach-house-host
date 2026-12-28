import { MapPin, MessageCircle, CalendarDays } from 'lucide-react';
import icone from '../assets/iconecasa210.png?w=128&format=webp';
import { LINKS_RODAPE } from '../utils/navegacao';
import { URL_POLITICA } from '../../shared/privacidade.js';
import { linkWhatsApp } from '../services/contato';

export default function Footer() {
  return (
    <footer className="px-2 pb-2 sm:px-4 sm:pb-4">
      <div className="relative overflow-hidden rounded-[2rem] bg-verde-escuro text-white sm:rounded-[2.5rem]">
        <div className="pointer-events-none absolute -right-32 -top-32 size-96 rounded-full bg-onda-casa/15 blur-3xl" />

        <div className="relative mx-auto max-w-7xl px-6 pb-8 pt-14 sm:px-10 sm:pt-20">
          {/* Chamada final */}
          <div className="flex flex-col justify-between gap-8 border-b border-white/10 pb-12 lg:flex-row lg:items-end">
            <div>
              <span className="text-xs font-semibold uppercase tracking-[0.2em] text-areia-casa">Casa 210 Beach House</span>
              <p className="mt-3 max-w-xl font-display text-3xl font-medium leading-tight text-balance sm:text-5xl">
                O mar de Maragogi está te esperando.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <a
                href="#reservar"
                className="inline-flex items-center gap-2 rounded-full bg-areia-casa px-6 py-3.5 text-sm font-semibold text-verde-escuro transition-colors hover:bg-white"
              >
                <CalendarDays className="size-4" />
                Ver datas disponíveis
              </a>
              <a
                href={linkWhatsApp()}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-white/10 px-6 py-3.5 text-sm font-semibold text-white ring-1 ring-white/20 transition-colors hover:bg-white/20"
              >
                <MessageCircle className="size-4" />
                Falar no WhatsApp
              </a>
            </div>
          </div>

          {/* Links e localização */}
          <div className="grid gap-10 py-12 sm:grid-cols-3">
            <div className="flex items-center gap-4">
              <span className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-2xl bg-white">
                <img src={icone} alt="" width="128" height="128" className="size-full scale-110 object-cover" />
              </span>
              <p className="text-sm leading-relaxed text-white/60">
                Casa de praia em condomínio fechado, a menos de 100 metros do mar.
              </p>
            </div>

            <nav>
              <p className="mb-4 text-xs font-semibold uppercase tracking-[0.2em] text-white/60">Navegação</p>
              <ul className="grid grid-cols-2 gap-2 text-sm">
                {LINKS_RODAPE.map((link) => (
                  <li key={link.href}>
                    <a href={link.href} className="text-white/75 transition-colors hover:text-areia-casa">
                      {link.rotulo}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>

            <div>
              <p className="mb-4 text-xs font-semibold uppercase tracking-[0.2em] text-white/60">Localização</p>
              <p className="flex items-start gap-2 text-sm text-white/75">
                <MapPin className="mt-0.5 size-4 shrink-0 text-areia-casa" />
                Maragogi, Alagoas — Brasil
              </p>
            </div>
          </div>

          <div className="flex flex-wrap justify-between gap-x-6 gap-y-2 border-t border-white/10 pt-6 text-xs text-white/60">
            &copy; {new Date().getFullYear()} Casa 210 Beach House. Todos os direitos reservados.
            <a href={URL_POLITICA} className="underline underline-offset-4 hover:text-white">Política de privacidade</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
