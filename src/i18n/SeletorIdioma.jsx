import { caminhoDoIdioma, IDIOMAS, LOCALES } from '../../shared/idiomas.js';
import { useIdioma } from './IdiomaContext';

const NOMES = { pt: 'Português', en: 'English', es: 'Español' };

/** Links de verdade (abrem em outra aba e são lidos pelo Google); o clique normal troca sem recarregar. */
export default function SeletorIdioma() {
  const { idioma, mudarIdioma, t } = useIdioma();

  const aoClicar = (evento, novo) => {
    if (evento.metaKey || evento.ctrlKey || evento.shiftKey || evento.button !== 0) return;
    evento.preventDefault();
    mudarIdioma(novo);
  };

  return (
    <ul aria-label={t.nav.idioma} className="flex items-center text-xs font-semibold uppercase">
      {IDIOMAS.map((opcao) => (
        <li key={opcao}>
          <a
            href={caminhoDoIdioma(opcao)}
            hrefLang={LOCALES[opcao]}
            lang={LOCALES[opcao]}
            aria-label={`${opcao.toUpperCase()} – ${NOMES[opcao]}`}
            aria-current={opcao === idioma ? 'true' : undefined}
            onClick={(evento) => aoClicar(evento, opcao)}
            className="grid min-h-9 min-w-7 place-items-center rounded-full text-verde-casa/80 transition-colors hover:text-verde-casa aria-[current]:bg-verde-claro aria-[current]:text-verde-casa sm:min-w-8"
          >
            {opcao}
          </a>
        </li>
      ))}
    </ul>
  );
}
