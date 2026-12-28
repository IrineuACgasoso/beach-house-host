import { MapPin, MessageCircle, CalendarDays } from 'lucide-react';
import Botao from '../ui/Botao';
import icone from '../assets/iconecasa210.png?w=128&format=webp';
import { LINKS_RODAPE } from './navegacao';
import { urlPolitica } from '../../shared/privacidade.js';
import { useIdioma } from '../i18n/IdiomaContext';
import { linkWhatsApp } from '../features/contato/contato';

export default function Footer() {
  const { idioma, t } = useIdioma();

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
                {t.rodape.chamada}
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Botao
                variante="areia" tamanho="grande"
                href="#reservar"
              >
                <CalendarDays className="size-4" />
                {t.rodape.verDatas}
              </Botao>
              <Botao
                variante="vidro" tamanho="grande" externo
                href={linkWhatsApp(t.contato.mensagem)}
              >
                <MessageCircle className="size-4" />
                {t.rodape.whatsapp}
              </Botao>
            </div>
          </div>

          {/* Links e localização */}
          <div className="grid gap-10 py-12 sm:grid-cols-3">
            <div className="flex items-center gap-4">
              <span className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-2xl bg-white">
                <img src={icone} alt="" width="128" height="128" className="size-full scale-110 object-cover" />
              </span>
              <p className="text-sm leading-relaxed text-white/60">
                {t.rodape.sobre}
              </p>
            </div>

            <nav>
              <p className="mb-4 text-xs font-semibold uppercase tracking-[0.2em] text-white/60">{t.rodape.navegacao}</p>
              <ul className="grid grid-cols-2 gap-2 text-sm">
                {LINKS_RODAPE.map((link) => (
                  <li key={link.href}>
                    <a href={link.href} className="text-white/75 transition-colors hover:text-areia-casa">
                      {t.nav[link.chave]}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>

            <div>
              <p className="mb-4 text-xs font-semibold uppercase tracking-[0.2em] text-white/60">{t.rodape.localizacao}</p>
              <p className="flex items-start gap-2 text-sm text-white/75">
                <MapPin className="mt-0.5 size-4 shrink-0 text-areia-casa" />
                {t.rodape.endereco}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap justify-between gap-x-6 gap-y-2 border-t border-white/10 pt-6 text-xs text-white/60">
            &copy; {new Date().getFullYear()} Casa 210 Beach House. {t.rodape.direitos}
            <a href={urlPolitica(idioma)} className="underline underline-offset-4 hover:text-white">{t.rodape.privacidade}</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
