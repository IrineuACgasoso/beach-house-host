// shared/ics.js — arquivo de calendário (.ics) da estadia, para "Adicionar à minha agenda".
import { somarDias } from './datas.js';

const escapar = (texto) =>
  String(texto).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');

/** O padrão limita cada linha a 75 bytes; a continuação começa com um espaço. */
function dobrar(linha) {
  const codificador = new TextEncoder();
  const partes = [];
  let atual = '';
  let bytes = 0;
  for (const caractere of linha) {
    const tamanho = codificador.encode(caractere).length;
    if (bytes + tamanho > 74) {
      partes.push(atual);
      atual = '';
      bytes = 0;
    }
    atual += caractere;
    bytes += tamanho;
  }
  return [...partes, atual].join('\r\n ');
}

export function gerarIcs({ dataInicio, dataFim, titulo, descricao, local, uid, agora = new Date() }) {
  const dia = (iso) => iso.replaceAll('-', '');
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Casa 210//Reservas//PT-BR',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${agora.toISOString().replace(/[-:]|\.\d{3}/g, '')}`,
    `DTSTART;VALUE=DATE:${dia(dataInicio)}`,
    // O fim é exclusivo: +1 para o dia da saída também aparecer na agenda do hóspede.
    `DTEND;VALUE=DATE:${dia(somarDias(dataFim, 1))}`,
    `SUMMARY:${escapar(titulo)}`,
    `DESCRIPTION:${escapar(descricao)}`,
    `LOCATION:${escapar(local)}`,
    'STATUS:TENTATIVE',
    'TRANSP:TRANSPARENT',
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].map(dobrar).join('\r\n');
}
