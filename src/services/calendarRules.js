// src/services/calendarRules.js
// Regras visuais e de clique do calendário. A lógica de datas vem de shared/datas.js,
// a mesma usada pela API para validar o pedido.
import { dataParaIso, primeiraOcupadaApos } from '../../shared/datas.js';

const isoOuNulo = (data) => (data ? dataParaIso(data) : null);

export const verificarDiaDesabilitado = ({ date, view }, datasReservadas, periodoSelecionado) => {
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
    if (limite) return dia > limite;
    return false;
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
