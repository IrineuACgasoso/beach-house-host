// src/services/agendaHospede.js — baixa o .ics da estadia ("Adicionar à minha agenda").
import { gerarIcs } from '../../shared/ics.js';
import { descreverHospedes } from '../../shared/precos.js';
import { CASA } from '../../shared/casa.js';
import { LOCALIZACAO } from '../data/conteudo';

export function baixarIcs({ dataInicio, dataFim, hospedes }) {
  const conteudo = gerarIcs({
    dataInicio,
    dataFim,
    uid: `${crypto.randomUUID()}@casa210`,
    titulo: `${CASA.nome} (aguardando confirmação)`,
    descricao: [
      `Check-in a partir das ${CASA.horarios.checkIn}, check-out até as ${CASA.horarios.checkOut}.`,
      descreverHospedes(hospedes),
      'Pedido enviado pelo site. A reserva só vale depois de confirmada.',
    ].join('\n'),
    local: LOCALIZACAO.regiao,
  });
  const url = URL.createObjectURL(new Blob([conteudo], { type: 'text/calendar;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'casa-210.ics';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
