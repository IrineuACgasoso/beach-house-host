// Baixa o .ics da estadia ("Adicionar à minha agenda").
import { gerarIcs } from '../../../shared/ics.js';
import { CASA } from '../../../shared/casa.js';

/** i: objeto devolvido por useIdioma() */
export function baixarIcs({ dataInicio, dataFim, hospedes }, i) {
  const { enviado: t } = i.t;
  const conteudo = gerarIcs({
    dataInicio,
    dataFim,
    uid: `${crypto.randomUUID()}@casa210`,
    titulo: `${CASA.nome} ${t.icsTitulo}`,
    descricao: [
      t.icsHorarios(i.hora(CASA.horarios.checkIn), i.hora(CASA.horarios.checkOut)),
      i.hospedes(hospedes),
      t.icsAviso,
    ].join('\n'),
    local: i.conteudo.LOCALIZACAO.regiao,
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
