// Junta textos, conteúdo e formatos de um idioma em um objeto só (o que `useIdioma()` devolve).
import pt from './pt.js';
import en from './en.js';
import es from './es.js';
import * as conteudo from '../data/conteudo.js';
import { formatarData, formatarDiaMes, formatarHora, localizar, LOCALES } from '../../shared/idiomas.js';
import { descreverHospedes, formatarMoeda } from '../../shared/precos.js';
import { nomeTemporada, textosComuns } from '../../shared/textos.js';

export const TEXTOS = { pt, en, es };

export function criarIdioma(idioma) {
  return {
    idioma,
    locale: LOCALES[idioma],
    t: TEXTOS[idioma],
    comum: textosComuns(idioma),
    conteudo: localizar({ ...conteudo }, idioma),
    local: (valor) => localizar(valor, idioma),
    moeda: (valor) => formatarMoeda(valor, idioma),
    data: (iso) => formatarData(iso, idioma),
    diaMes: (iso) => formatarDiaMes(iso, idioma),
    hora: (hora) => formatarHora(hora, idioma),
    hospedes: (grupo) => descreverHospedes(grupo, idioma),
    temporada: (nome) => nomeTemporada(nome, idioma),
  };
}
