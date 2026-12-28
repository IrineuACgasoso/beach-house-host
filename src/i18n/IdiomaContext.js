import { createContext, useContext } from 'react';

export const IdiomaContext = createContext(null);

/** const { t, conteudo, moeda, data } = useIdioma() — veja criarIdioma.js */
export function useIdioma() {
  const contexto = useContext(IdiomaContext);
  if (!contexto) throw new Error('useIdioma precisa estar dentro de <IdiomaProvider>.');
  return contexto;
}
