import { useState } from 'react';
import { LockOpen } from 'lucide-react';
import Botao from '../../ui/Botao';
import Cartao from '../../ui/Cartao';
import { textoBloqueio } from './situacoes';

function Bloqueio({ item, onLiberar }) {
  const [confirmando, setConfirmando] = useState(false);
  const [enviando, setEnviando] = useState(false);

  const liberar = async () => {
    setEnviando(true);
    await onLiberar(item);
    setEnviando(false);
    setConfirmando(false);
  };

  return (
    <li className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-6">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-slate-700">{textoBloqueio(item)}</p>
        <p className="break-words text-sm text-slate-500">{item.titulo || 'Sem motivo anotado'}</p>
      </div>
      {confirmando ? (
        <div className="flex gap-2">
          <Botao tamanho="pequeno" onClick={liberar} disabled={enviando}>{enviando ? 'Liberando...' : 'Sim, liberar'}</Botao>
          <Botao tamanho="pequeno" variante="claro" onClick={() => setConfirmando(false)} disabled={enviando}>Voltar</Botao>
        </div>
      ) : (
        <Botao tamanho="pequeno" variante="claro" onClick={() => setConfirmando(true)} aria-label={`Liberar ${textoBloqueio(item)}`}>
          <LockOpen className="size-4" /> Liberar
        </Botao>
      )}
    </li>
  );
}

export default function ListaBloqueios({ itens, onLiberar }) {
  return (
    <Cartao as="ul" className="divide-y divide-verde-claro">
      {itens.map((item) => <Bloqueio key={item.id} item={item} onLiberar={onLiberar} />)}
    </Cartao>
  );
}
