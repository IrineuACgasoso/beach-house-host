import { useEffect, useMemo, useState } from 'react';
import { caminhoDoIdioma, idiomaDoCaminho } from '../../shared/idiomas.js';
import { IdiomaContext } from './IdiomaContext';
import { criarIdioma } from './criarIdioma';
import { META } from './meta';

// O idioma vem do endereço: / (português), /en/ ou /es/.
export default function IdiomaProvider({ children }) {
  const [idioma, setIdioma] = useState(() => idiomaDoCaminho(window.location.pathname));

  const valor = useMemo(
    () => ({
      ...criarIdioma(idioma),
      // Troca sem recarregar: as datas e os dados já preenchidos continuam na tela.
      mudarIdioma: (novo) => {
        window.history.replaceState(null, '', caminhoDoIdioma(novo) + window.location.search);
        setIdioma(novo);
      },
    }),
    [idioma]
  );

  useEffect(() => {
    document.documentElement.lang = valor.locale;
    document.title = META[idioma].titulo;
  }, [idioma, valor.locale]);

  return <IdiomaContext.Provider value={valor}>{children}</IdiomaContext.Provider>;
}
