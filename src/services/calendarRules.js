// src/services/calendarRules.js
// Regras visuais e de clique do calendário. A lógica de datas vem de shared/datas.js,
// a mesma usada pela API para validar o pedido.
import { dataParaIso, primeiraOcupadaApos, contarNoites, somarDias, MAX_NOITES } from '../../shared/datas.js';

const isoOuNulo = (data) => (data ? dataParaIso(data) : null);

/** true se `fim` respeita o mínimo de noites da estadia (sem regra de mínimo, sempre true). */
const respeitaMinimo = (inicio, fim, minimoNoitesPara) =>
  !minimoNoitesPara || contarNoites(inicio, fim) >= minimoNoitesPara(inicio, fim);

/**
 * true se, a partir do check-in, existe ALGUM check-out possível: antes de esbarrar na próxima
 * reserva e respeitando o mínimo de noites. Serve para avisar o hóspede quando a "janela" é curta.
 */
export function existeCheckoutValido(inicioIso, datasReservadas, { minimoNoitesPara } = {}) {
  const limite = primeiraOcupadaApos(inicioIso, datasReservadas) ?? somarDias(inicioIso, MAX_NOITES);
  for (let fim = somarDias(inicioIso, 1); fim <= limite; fim = somarDias(fim, 1)) {
    if (respeitaMinimo(inicioIso, fim, minimoNoitesPara)) return true;
  }
  return false;
}

/**
 * @param regras.minimoNoitesPara (inicio, fim) => número — opcional; quando presente, check-outs que
 *        deixariam a estadia abaixo do mínimo ficam desabilitados.
 */
export const verificarDiaDesabilitado = ({ date, view }, datasReservadas, periodoSelecionado, regras = {}) => {
  if (view !== 'month') return false;

  const dia = dataParaIso(date);
  if (dia < dataParaIso(new Date())) return true;

  const [inicio, fim] = (periodoSelecionado || [null, null]).map(isoOuNulo);

  // Escolhendo o check-out
  if (inicio && !fim) {
    // O próprio check-in continua clicável (para desfazer a seleção)
    if (dia === inicio) return false;
    // Check-out não pode ser antes do check-in
    if (dia < inicio) return true;

    // Não dá para "pular" uma reserva: o limite é a primeira noite ocupada depois do check-in.
    // Nesse dia o hóspede PODE sair (dia de virada), mas não depois.
    const limite = primeiraOcupadaApos(inicio, datasReservadas);
    if (limite && dia > limite) return true;

    // Mínimo de noites (pode variar por temporada)
    return !respeitaMinimo(inicio, dia, regras.minimoNoitesPara);
  }

  return datasReservadas.includes(dia);
};

export const obterClasseDoAzulejo = ({ date, view }, datasReservadas, periodoSelecionado) => {
  if (view !== 'month') return '';

  const dia = dataParaIso(date);
  const [inicio, fim] = (periodoSelecionado || [null, null]).map(isoOuNulo);

  if (datasReservadas.includes(dia)) {
    // Check-out escolhido no dia de virada
    if (fim && dia === fim) return 'react-calendar__tile--rangeEnd';
    // Enquanto escolhe a saída, o dia de virada aparece como "só check-out"
    if (inicio && !fim && dia === primeiraOcupadaApos(inicio, datasReservadas)) return 'tile-somente-checkout';
    return 'tile-reservado';
  }

  if (!inicio) return '';
  if (dia === inicio) return 'react-calendar__tile--rangeStart';
  if (fim && dia === fim) return 'react-calendar__tile--rangeEnd';
  if (fim && dia > inicio && dia < fim) return 'react-calendar__tile--range';
  return '';
};
