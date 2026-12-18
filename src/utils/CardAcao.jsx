import { ArrowUpRight } from 'lucide-react';
import { executarAcaoRedirect } from '../services/redirectActions';

export default function CardAcao({ icone, titulo, descricao, acao, onClick }) {
  // Prioriza a função local (ex.: trocar de aba); se não houver, usa o serviço de links.
  const handleClique = () => {
    if (onClick) onClick();
    else if (acao) executarAcaoRedirect(acao);
  };

  const interativo = Boolean(acao || onClick);
  const Elemento = interativo ? 'button' : 'div';

  return (
    <Elemento
      {...(interativo ? { type: 'button', onClick: handleClique } : {})}
      className={`group relative flex w-full gap-4 rounded-2xl bg-white p-4 text-left ring-1 ring-verde-casa/5 transition-all duration-200 ${
        interativo
          ? 'cursor-pointer hover:-translate-y-0.5 hover:shadow-suave hover:ring-areia-casa/60 active:translate-y-0'
          : ''
      }`}
    >
      <span
        className={`grid size-11 shrink-0 place-items-center rounded-xl bg-onda-clara text-onda-casa transition-colors ${
          interativo ? 'group-hover:bg-areia-casa group-hover:text-white' : ''
        }`}
      >
        {icone}
      </span>
      <span className="flex min-w-0 flex-col gap-1 pr-6">
        <span className="text-sm font-semibold text-verde-casa">{titulo}</span>
        <span className="text-[13px] leading-snug text-slate-500">{descricao}</span>
      </span>
      {interativo && (
        <ArrowUpRight className="absolute right-4 top-4 size-4 text-slate-300 transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-areia-escura" />
      )}
    </Elemento>
  );
}
