import { useEffect, useRef } from 'react';
import { CalendarPlus, CheckCircle2, MessageCircle } from 'lucide-react';
import { linkWhatsApp, mensagemReserva } from '../contato/contato';
import { baixarIcs } from './agendaHospede';
import { useReserva } from './ReservaContext';
import ResumoEstadia from './ResumoEstadia';
import Botao from '../../ui/Botao';
import { useIdioma } from '../../i18n/IdiomaContext';

export default function PedidoEnviado({ emailEnviado, email, onConcluir }) {
  const { dataInicio, dataFim, hospedes, orcamento } = useReserva();
  const i = useIdioma();
  const { enviado: t } = i.t;

  // O formulário sumiu: leva o foco (e a tela) para a confirmação.
  const tituloRef = useRef(null);
  useEffect(() => {
    tituloRef.current.focus({ preventScroll: true });
    tituloRef.current.scrollIntoView({ block: 'center' });
  }, []);

  const passos = [
    emailEnviado
      ? t.copia(email)
      : t.naAgenda,
    t.conversa,
    t.confirmacao,
  ];

  return (
    <div className="flex animate-scale-in flex-col gap-5 py-2">
      <div className="flex flex-col items-center gap-3 text-center">
        <span className="grid size-16 place-items-center rounded-full bg-verde-claro">
          <CheckCircle2 className="size-8 text-verde-casa" />
        </span>
        <h3 ref={tituloRef} tabIndex={-1} className="font-display text-3xl font-medium text-verde-casa outline-none">
          {t.titulo}
        </h3>
        <p className="text-sm text-slate-600">{t.aviso}</p>
      </div>

      <ResumoEstadia />

      <div>
        <h4 className="mb-3 font-semibold text-verde-casa">{t.proximos}</h4>
        <ol className="flex flex-col gap-3 text-sm leading-relaxed text-slate-600">
          {passos.map((passo, indice) => (
            <li key={passo} className="flex gap-3">
              <span className="grid size-6 shrink-0 place-items-center rounded-full bg-onda-clara text-xs font-semibold text-verde-casa">
                {indice + 1}
              </span>
              <span className="min-w-0 break-words">{passo}</span>
            </li>
          ))}
        </ol>
      </div>

      <div className="flex flex-col gap-2">
        <Botao
          tamanho="bloco" externo
          href={linkWhatsApp(mensagemReserva({ dataInicio, dataFim, hospedes, orcamento }, i))}
        >
          <MessageCircle className="size-5" />
          {t.whatsapp}
        </Botao>
        <button
          type="button"
          onClick={() => baixarIcs({ dataInicio, dataFim, hospedes }, i)}
          className="flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-sm font-semibold text-verde-casa ring-1 ring-verde-casa/15 transition-colors hover:bg-verde-claro"
        >
          <CalendarPlus className="size-4" />
          {t.agenda}
        </button>
        <button
          type="button"
          onClick={onConcluir}
          className="w-full py-2 text-sm font-semibold text-slate-500 transition-colors hover:text-verde-casa"
        >
          {t.voltar}
        </button>
      </div>
    </div>
  );
}
