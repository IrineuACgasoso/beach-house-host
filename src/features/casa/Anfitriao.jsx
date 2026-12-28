import { Clock, Languages } from 'lucide-react';
import CabecalhoSecao from '../../ui/CabecalhoSecao';
import Cartao from '../../ui/Cartao';
import { useIdioma } from '../../i18n/IdiomaContext';

export default function Anfitriao() {
  const { t, conteudo: { ANFITRIAO } } = useIdioma();
  if (!ANFITRIAO) return null;
  const { nome, foto, bio, tempoResposta, idiomas = [] } = ANFITRIAO;

  return (
    <section id="anfitriao" className="flex flex-col gap-8">
      <CabecalhoSecao sobretitulo={t.anfitriao.sobretitulo} titulo={nome} />
      <Cartao className="flex flex-col gap-6 p-6 sm:flex-row sm:p-8">
        {foto && <img src={foto} alt={nome} loading="lazy" className="size-24 shrink-0 rounded-full object-cover" />}
        <div className="flex flex-col gap-3 text-sm leading-relaxed text-slate-600">
          {bio && <p>{bio}</p>}
          {tempoResposta && (
            <p className="flex items-center gap-2"><Clock className="size-4 text-onda-casa" /> {t.anfitriao.responde} {tempoResposta}</p>
          )}
          {idiomas.length > 0 && (
            <p className="flex items-center gap-2"><Languages className="size-4 text-onda-casa" /> {idiomas.join(', ')}</p>
          )}
        </div>
      </Cartao>
    </section>
  );
}
