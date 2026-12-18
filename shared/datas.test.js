import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  isoValida,
  hojeIso,
  somarDias,
  contarNoites,
  isoParaBrasileiro,
  eventosParaDatasOcupadas,
  intervaloConflita,
  primeiraOcupadaApos,
} from './datas.js';

test('isoValida aceita só datas reais no formato AAAA-MM-DD', () => {
  assert.equal(isoValida('2026-12-31'), true);
  assert.equal(isoValida('2028-02-29'), true);
  assert.equal(isoValida('2027-02-29'), false);
  assert.equal(isoValida('2026-13-01'), false);
  assert.equal(isoValida('31/12/2026'), false);
  assert.equal(isoValida('2026-12-31T00:00:00Z'), false);
  assert.equal(isoValida(undefined), false);
});

test('hojeIso usa o fuso da casa, não UTC', () => {
  // 02:00 UTC de 18/12 ainda é 17/12 em Maceió (UTC-3)
  assert.equal(hojeIso('America/Maceio', new Date('2026-12-18T02:00:00Z')), '2026-12-17');
  assert.equal(hojeIso('America/Maceio', new Date('2026-12-18T04:00:00Z')), '2026-12-18');
});

test('somarDias e contarNoites atravessam meses e anos', () => {
  assert.equal(somarDias('2026-12-30', 3), '2027-01-02');
  assert.equal(somarDias('2027-03-01', -1), '2027-02-28');
  assert.equal(contarNoites('2026-12-28', '2027-01-04'), 7);
});

test('isoParaBrasileiro', () => {
  assert.equal(isoParaBrasileiro('2027-01-05'), '05/01/2027');
});

test('evento de dia inteiro ocupa [início, fim) — o dia de check-out fica livre', () => {
  const ocupadas = eventosParaDatasOcupadas([
    { start: { date: '2026-12-20' }, end: { date: '2026-12-23' } },
  ]);
  assert.deepEqual(ocupadas, ['2026-12-20', '2026-12-21', '2026-12-22']);
});

test('evento com horário ocupa também o último dia', () => {
  const ocupadas = eventosParaDatasOcupadas([
    { start: { dateTime: '2026-12-20T14:00:00-03:00' }, end: { dateTime: '2026-12-21T11:00:00-03:00' } },
  ]);
  assert.deepEqual(ocupadas, ['2026-12-20', '2026-12-21']);
});

test('ignora cancelados, "Disponível" e eventos malformados; remove duplicados', () => {
  const ocupadas = eventosParaDatasOcupadas([
    { start: { date: '2026-12-20' }, end: { date: '2026-12-22' } },
    { start: { date: '2026-12-21' }, end: { date: '2026-12-23' } },
    { status: 'cancelled', start: { date: '2026-12-25' }, end: { date: '2026-12-26' } },
    { transparency: 'transparent', start: { date: '2026-12-27' }, end: { date: '2026-12-28' } },
    { start: {} },
  ]);
  assert.deepEqual(ocupadas, ['2026-12-20', '2026-12-21', '2026-12-22']);
});

test('intervaloConflita respeita o dia de virada', () => {
  const ocupadas = ['2026-12-20', '2026-12-21'];
  // sair no dia em que outro hóspede entra: ok
  assert.equal(intervaloConflita('2026-12-15', '2026-12-20', ocupadas), false);
  // entrar no dia em que o outro sai: ok
  assert.equal(intervaloConflita('2026-12-22', '2026-12-25', ocupadas), false);
  // sobreposição
  assert.equal(intervaloConflita('2026-12-18', '2026-12-21', ocupadas), true);
  // englobando a reserva inteira
  assert.equal(intervaloConflita('2026-12-10', '2026-12-30', ocupadas), true);
});

test('primeiraOcupadaApos encontra o limite de check-out', () => {
  const ocupadas = ['2026-12-05', '2026-12-20', '2026-12-28'];
  assert.equal(primeiraOcupadaApos('2026-12-10', ocupadas), '2026-12-20');
  assert.equal(primeiraOcupadaApos('2026-12-29', ocupadas), null);
});
