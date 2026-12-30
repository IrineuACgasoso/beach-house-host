import { ArrowRight, MessageCircle, Moon, Users, Wallet } from 'lucide-react';
import { formatarData } from '../../../shared/idiomas.js';
import { formatarMoeda } from '../../../shared/precos.js';
import Botao from '../../ui/Botao';
import Cartao from '../../ui/Cartao';
import { quando, SITUACOES, textoNoites } from './situacoes';

const Detalhe = ({ icone: Icone, children }) => (
  <li className="flex items-center gap-2"><Icone className="size-4 shrink-0 text-onda-casa" />{children}</li>
);

export default function CartaoReserva({ item, hoje }) {
  const { rotulo, etiqueta } = SITUACOES[item.tipo];
  return (
    <Cartao as="li" className="p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
        <span className={`rounded-full px-2.5 py-1 ${etiqueta}`}>{rotulo}</span>
        <span className="text-slate-500">{quando(item, hoje)}</span>
      </div>
      <h3 className="mt-3 break-words font-display text-xl font-medium text-verde-casa">{item.titulo}</h3>
      <p className="mt-0.5 text-sm font-semibold text-slate-700">
        {formatarData(item.dataInicio)} a {formatarData(item.dataFim)}
      </p>
      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-600">
        <Detalhe icone={Moon}>{textoNoites(item)}</Detalhe>
        {item.hospedes && <Detalhe icone={Users}>{item.hospedes}</Detalhe>}
        {item.total && (
          <Detalhe icone={Wallet}>
            {item.total}{item.sinalPago ? ` (sinal de ${formatarMoeda(item.sinalPago)} pago)` : ''}
          </Detalhe>
        )}
      </ul>
      {(item.telefone || item.email) && (
        <p className="mt-3 break-words text-sm text-slate-500">{[item.telefone, item.email].filter(Boolean).join(' · ')}</p>
      )}
      {(item.linkDecisao || item.whatsapp) && (
        <div className="mt-4 flex flex-wrap gap-2">
          {item.linkDecisao && (
            <Botao tamanho="pequeno" href={item.linkDecisao} externo>
              {item.tipo === 'pendente' ? 'Responder ao pedido' : 'Ver o sinal'} <ArrowRight className="size-4" />
            </Botao>
          )}
          {item.whatsapp && (
            <Botao tamanho="pequeno" variante="claro" href={`https://wa.me/${item.whatsapp}`} externo>
              <MessageCircle className="size-4" /> WhatsApp
            </Botao>
          )}
        </div>
      )}
    </Cartao>
  );
}
