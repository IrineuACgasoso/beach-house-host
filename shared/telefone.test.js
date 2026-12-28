import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatarTelefone, numeroComPais } from './telefone.js';

test('máscara acompanha a digitação', () => {
  const casos = {
    '': '', 8: '(8', 82: '(82', 829: '(82) 9', '82999991': '(82) 9999-91',
    '8233334444': '(82) 3333-4444', '82999991234': '(82) 99999-1234',
    '5582999991234': '(82) 99999-1234', // colado com o código do país
    '55999991234': '(55) 99999-1234', // DDD 55 (RS) não é código do país
    '+351 912 345 678': '+351 912 345 678',
  };
  for (const [entrada, saida] of Object.entries(casos)) {
    assert.equal(formatarTelefone(entrada), saida);
    assert.equal(formatarTelefone(saida), saida, 'formatar de novo não muda nada');
  }
});

test('número com país: Brasil, exterior e inválidos', () => {
  assert.equal(numeroComPais('(82) 99999-1234'), '5582999991234');
  assert.equal(numeroComPais('+55 82 99999-1234'), '5582999991234');
  assert.equal(numeroComPais('(55) 99999-1234'), '5555999991234');
  assert.equal(numeroComPais('+1 415 555 0100'), '14155550100');
  for (const ruim of ['', undefined, '99999-1234', '829999912345', '+55 99999', '+12']) {
    assert.equal(numeroComPais(ruim), null, String(ruim));
  }
});
