import { useEffect, useRef } from 'react';
import { CalendarDays, CalendarPlus, CheckCircle2, MessageCircle, Users } from 'lucide-react';
import { linkWhatsApp, mensagemReserva } from '../../services/contato';
import { baixarIcs } from '../../services/agendaHospede';
import { isoParaBrasileiro } from '../../../shared/datas.js';
import { descreverHospedes, formatarMoeda } from '../../../shared/precos.js';
import { useReserva } from '../Reserva/ReservaContext';

export default function PedidoEnviado({ emailEnviado, email, onConcluir }) {
  const { dataInicio, dataFim, hospedes, orcamento } = useReserva();
  const { noites, total } = orcamento;

  // O formulário sumiu: leva o foco (e a tela) para a confirmação.
  const tituloRef = useRef(null);
  useEffect(() => {
    tituloRef.current.focus({ preventScroll: true });
    tituloRef.current.scrollIntoView({ block: 'center' });
  }, []);

  const passos = [
    emailEnviado
      ? `Enviamos uma cópia do pedido para ${email}.`
      : 'Seu pedido já está na nossa agenda, e as datas ficam bloqueadas enquanto conversamos.',
    'Falamos com você pelo WhatsApp para combinar os detalhes e o pagamento.',
    'Com tudo combinado, a reserva é confirmada.',
  ];

  return (
    <div className="flex animate-scale-in flex-col gap-5 py-2">
      <div className="flex flex-col items-center gap-3 text-center">
        <span className="grid size-16 place-items-center rounded-full bg-verde-claro">
          <CheckCircle2 className="size-8 text-verde-casa" />
        </span>
        <h3 ref={tituloRef} tabIndex={-1} className="font-display text-3xl font-medium text-verde-casa outline-none">
          Pedido enviado!
        </h3>
        <p className="text-sm text-slate-600">Ainda não é uma reserva confirmada. Nada foi cobrado.</p>
      </div>

      <div className="flex flex-col gap-2 rounded-2xl bg-verde-claro px-4 py-3 text-sm text-verde-casa">
        <p className="flex items-center gap-3">
          <CalendarDays className="size-4 shrink-0" />
          <span>
            <strong>{isoParaBrasileiro(dataInicio)}</strong> → <strong>{isoParaBrasileiro(dataFim)}</strong> · {noites}{' '}
            {noites === 1 ? 'noite' : 'noites'}
          </span>
        </p>
        <p className="flex items-center gap-3">
          <Users className="size-4 shrink-0" /> {descreverHospedes(hospedes)}
        </p>
        <p className="flex items-baseline justify-between gap-3 border-t border-verde-casa/10 pt-2">
          <span className="font-semibold">Total estimado</span>
          <span className="font-display text-lg font-medium tabular-nums">{formatarMoeda(total)}</span>
        </p>
      </div>

      <div>
        <h4 className="mb-3 font-semibold text-verde-casa">Próximos passos</h4>
        <ol className="flex flex-col gap-3 text-sm leading-relaxed text-slate-600">
          {passos.map((passo, i) => (
            <li key={passo} className="flex gap-3">
              <span className="grid size-6 shrink-0 place-items-center rounded-full bg-onda-clara text-xs font-semibold text-verde-casa">
                {i + 1}
              </span>
              <span className="min-w-0 break-words">{passo}</span>
            </li>
          ))}
        </ol>
      </div>

      <div className="flex flex-col gap-2">
        <a
          href={linkWhatsApp(mensagemReserva({ dataInicio, dataFim, hospedes, orcamento }))}
          target="_blank"
          rel="noopener noreferrer"
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-verde-casa py-4 font-semibold text-white transition-colors hover:bg-verde-escuro"
        >
          <MessageCircle className="size-5" />
          Enviar resumo no WhatsApp
        </a>
        <button
          type="button"
          onClick={() => baixarIcs({ dataInicio, dataFim, hospedes })}
          className="flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-sm font-semibold text-verde-casa ring-1 ring-verde-casa/15 transition-colors hover:bg-verde-claro"
        >
          <CalendarPlus className="size-4" />
          Adicionar à minha agenda
        </button>
        <button
          type="button"
          onClick={onConcluir}
          className="w-full py-2 text-sm font-semibold text-slate-500 transition-colors hover:text-verde-casa"
        >
          Voltar ao calendário
        </button>
      </div>
    </div>
  );
}
