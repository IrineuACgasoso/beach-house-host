import { test } from 'node:test';
import assert from 'node:assert/strict';
import { verificarDiaDesabilitado, obterClasseDoAzulejo, existeCheckoutValido } from '../src/features/reserva/calendarRules.js';
import { dataParaIso, isoParaData, somarDias } from '../shared/datas.js';

const hoje = dataParaIso(new Date());
const d = (n) => isoParaData(somarDias(hoje, n));
const iso = (n) => somarDias(hoje, n);
const mes = (n) => ({ date: d(n), view: 'month' });

// Outra reserva ocupa as noites +10, +11, +12 (check-out no dia +13)
const ocupadas = [iso(10), iso(11), iso(12)];

test('passado e noites ocupadas ficam desabilitados sem seleção', () => {
  assert.equal(verificarDiaDesabilitado(mes(-1), ocupadas, [null, null]), true);
  assert.equal(verificarDiaDesabilitado(mes(5), ocupadas, [null, null]), false);
  assert.equal(verificarDiaDesabilitado(mes(10), ocupadas, [null, null]), true);
  // dia de check-out da outra reserva é livre para check-in
  assert.equal(verificarDiaDesabilitado(mes(13), ocupadas, [null, null]), false);
});

test('escolhendo check-out: pode sair no dia de virada, mas não depois', () => {
  const periodo = [d(5), null];
  assert.equal(verificarDiaDesabilitado(mes(4), ocupadas, periodo), true);   // antes do check-in
  assert.equal(verificarDiaDesabilitado(mes(5), ocupadas, periodo), false);  // o próprio check-in (desfaz)
  assert.equal(verificarDiaDesabilitado(mes(9), ocupadas, periodo), false);
  assert.equal(verificarDiaDesabilitado(mes(10), ocupadas, periodo), false); // dia de virada
  assert.equal(verificarDiaDesabilitado(mes(11), ocupadas, periodo), true);  // pularia a reserva
  assert.equal(obterClasseDoAzulejo(mes(10), ocupadas, periodo), 'tile-somente-checkout');
  assert.equal(obterClasseDoAzulejo(mes(11), ocupadas, periodo), 'tile-reservado');
});

test('intervalo completo terminando no dia de virada mostra o fim da seleção', () => {
  const periodo = [d(5), d(10)];
  assert.equal(obterClasseDoAzulejo(mes(5), ocupadas, periodo), 'react-calendar__tile--rangeStart');
  assert.equal(obterClasseDoAzulejo(mes(7), ocupadas, periodo), 'react-calendar__tile--range');
  assert.equal(obterClasseDoAzulejo(mes(10), ocupadas, periodo), 'react-calendar__tile--rangeEnd');
});

test('fora da visão de mês nada é desabilitado nem pintado', () => {
  assert.equal(verificarDiaDesabilitado({ date: d(10), view: 'year' }, ocupadas, [null, null]), false);
  assert.equal(obterClasseDoAzulejo({ date: d(10), view: 'year' }, ocupadas, [null, null]), '');
});

test('mínimo de noites desabilita check-outs curtos demais', () => {
  const regras = { minimoNoitesPara: () => 3 };
  const periodo = [d(1), null];
  assert.equal(verificarDiaDesabilitado(mes(2), ocupadas, periodo, regras), true);
  assert.equal(verificarDiaDesabilitado(mes(3), ocupadas, periodo, regras), true);
  assert.equal(verificarDiaDesabilitado(mes(4), ocupadas, periodo, regras), false);
  // Sem regras, comportamento antigo
  assert.equal(verificarDiaDesabilitado(mes(2), ocupadas, periodo), false);
});

test('existeCheckoutValido detecta janelas menores que o mínimo', () => {
  const regras = { minimoNoitesPara: () => 3 };
  // Do +8 até a reserva no +10 só cabem 2 noites
  assert.equal(existeCheckoutValido(iso(8), ocupadas, regras), false);
  assert.equal(existeCheckoutValido(iso(7), ocupadas, regras), true);
  // Depois da reserva não há limite
  assert.equal(existeCheckoutValido(iso(13), ocupadas, regras), true);
  assert.equal(existeCheckoutValido(iso(8), ocupadas), true);
});
