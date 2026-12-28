import { ChevronDown } from 'lucide-react';
import CabecalhoSecao from '../../ui/CabecalhoSecao';
import Cartao from '../../ui/Cartao';
import { useIdioma } from '../../i18n/IdiomaContext';
import { linkWhatsApp } from '../contato/contato';

export default function PerguntasFrequentes() {
  const { t: { duvidas: t, contato }, conteudo: { PERGUNTAS } } = useIdioma();

  return (
    <section id="duvidas" className="flex flex-col gap-8">
      <CabecalhoSecao sobretitulo={t.sobretitulo} titulo={t.titulo} />
      <Cartao className="divide-y divide-verde-claro px-6">
        {PERGUNTAS.map(({ pergunta, resposta }) => (
          <details key={pergunta} className="group">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 font-semibold text-verde-casa [&::-webkit-details-marker]:hidden">
              {pergunta}
              <ChevronDown className="size-5 shrink-0 text-onda-casa transition-transform group-open:rotate-180" />
            </summary>
            <p className="pb-5 text-sm leading-relaxed text-slate-600">{resposta}</p>
          </details>
        ))}
      </Cartao>
      <p className="text-sm text-slate-600">
        {t.naoAchou}{' '}
        <a
          href={linkWhatsApp(contato.mensagem)}
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold text-verde-casa underline underline-offset-4"
        >
          {t.pergunte}
        </a>
      </p>
    </section>
  );
}
