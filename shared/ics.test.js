import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gerarIcs } from './ics.js';

test('gera um .ics válido, com o dia da saída incluído', () => {
  const ics = gerarIcs({
    dataInicio: '2026-12-30', dataFim: '2026-12-31', uid: 'abc@casa210',
    titulo: 'Casa 210; praia, sol', descricao: `Linha 1\nLinha 2 ${'ção '.repeat(40)}`, local: 'Maragogi, AL',
    agora: new Date('2026-12-28T12:34:56.789Z'),
  });
  assert.match(ics, /DTSTART;VALUE=DATE:20261230\r\n/);
  assert.match(ics, /DTEND;VALUE=DATE:20270101\r\n/);
  assert.match(ics, /DTSTAMP:20261228T123456Z\r\n/);
  assert.match(ics, /SUMMARY:Casa 210\\; praia\\, sol\r\n/);
  assert.match(ics, /Linha 1\\nLinha 2/);
  for (const linha of ics.split('\r\n')) assert.ok(Buffer.byteLength(linha) <= 75, linha);
  assert.ok(ics.endsWith('END:VCALENDAR\r\n'));
});
