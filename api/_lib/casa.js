// api/_lib/casa.js — configuração da casa em vigor: a planilha de preços, se houver, ou shared/casa.js.
import { CASA } from '../../shared/casa.js';
import { ABAS, lerConfiguracao } from '../../shared/planilha.js';
import { lerPlanilha } from './google.js';

const VALIDADE_MS = 60_000;
let cache = null; // { id, em, casa }

/**
 * Com GOOGLE_SHEETS_ID definida, nunca cai para os preços de shared/casa.js: se a planilha falhar,
 * usa a última leitura boa desta instância ou lança erro (o hóspede não vê um preço errado).
 */
export async function casaAtual(agora = Date.now()) {
  const id = process.env.GOOGLE_SHEETS_ID;
  if (!id) return CASA;
  const anterior = cache?.id === id ? cache : null;
  if (anterior && agora - anterior.em < VALIDADE_MS) return anterior.casa;

  try {
    const [precos, temporadas] = await lerPlanilha(id, [ABAS.precos, ABAS.temporadas]);
    cache = { id, em: agora, casa: { ...CASA, ...lerConfiguracao({ precos, temporadas }) } };
    return cache.casa;
  } catch (erro) {
    if (!anterior) throw erro;
    console.error('⚠️ Planilha de preços com problema; usando a última leitura boa:', erro.message);
    return anterior.casa;
  }
}

/** Só o que o navegador precisa (e que pode mudar sem deploy). */
export const configuracaoPublica = ({ precos, minimoNoites, temporadas }) => ({ precos, minimoNoites, temporadas });
