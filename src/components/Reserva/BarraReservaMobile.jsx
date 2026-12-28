// src/components/Reserva/BarraReservaMobile.jsx
// Barra fixa no rodapé do celular com o preço e o atalho para reservar (padrão dos apps de aluguel).
// Some no topo da página (hero) e enquanto o widget de reserva está na tela.
import { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { useReserva } from './ReservaContext';
import { isoParaBrasileiro } from '../../../shared/datas.js';
import { diariaAPartirDe, formatarMoeda } from '../../../shared/precos.js';

export default function BarraReservaMobile() {
  const { orcamento, dataInicio, dataFim } = useReserva();
  const [passouDoTopo, setPassouDoTopo] = useState(false);
  const [widgetNaTela, setWidgetNaTela] = useState(false);

  useEffect(() => {
    const aoRolar = () => setPassouDoTopo(window.scrollY > window.innerHeight * 0.6);
    aoRolar();
    window.addEventListener('scroll', aoRolar, { passive: true });

    const widget = document.getElementById('reservar');
    const observador = widget
      ? new IntersectionObserver(([entrada]) => setWidgetNaTela(entrada.isIntersecting), { threshold: 0.1 })
      : null;
    if (widget) observador.observe(widget);

    return () => {
      window.removeEventListener('scroll', aoRolar);
      observador?.disconnect();
    };
  }, []);

  const visivel = passouDoTopo && !widgetNaTela;

  return (
    <div
      inert={!visivel}
      className={`fixed inset-x-0 bottom-0 z-30 border-t border-verde-casa/10 bg-white/95 px-5 pt-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] shadow-[0_-12px_32px_-16px_rgb(44_76_59/0.25)] backdrop-blur-xl transition-transform duration-300 lg:hidden ${
        visivel ? 'translate-y-0' : 'translate-y-full'
      }`}
    >
      <div className="mx-auto flex max-w-xl items-center justify-between gap-4">
        <div className="min-w-0">
          {orcamento ? (
            <>
              <p className="flex items-baseline gap-1.5">
                <span className="font-display text-xl font-medium text-verde-casa">{formatarMoeda(orcamento.total)}</span>
                <span className="text-xs text-slate-500">total</span>
              </p>
              <p className="truncate text-xs text-slate-500">
                {isoParaBrasileiro(dataInicio).slice(0, 5)} – {isoParaBrasileiro(dataFim).slice(0, 5)} · {orcamento.noites}{' '}
                {orcamento.noites === 1 ? 'noite' : 'noites'}
              </p>
            </>
          ) : (
            <>
              <p className="flex items-baseline gap-1.5">
                <span className="text-xs text-slate-500">A partir de</span>
                <span className="font-display text-xl font-medium text-verde-casa">{formatarMoeda(diariaAPartirDe())}</span>
                <span className="text-xs text-slate-500">/ noite</span>
              </p>
              <p className="truncate text-xs text-slate-500">Escolha as datas para ver o total</p>
            </>
          )}
        </div>

        <a
          href="#reservar"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-verde-casa px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-verde-casa/25 transition-colors hover:bg-verde-escuro"
        >
          {orcamento ? 'Continuar' : 'Ver datas'}
          <ArrowRight className="size-4" />
        </a>
      </div>
    </div>
  );
}
