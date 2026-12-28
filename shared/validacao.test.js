import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validarPedidoReserva as validarComCasaReal } from './validacao.js';
import { CASA_TESTE } from '../tests/fixtures/casaTeste.js';

const validarPedidoReserva = (corpo, opcoes) => validarComCasaReal(corpo, { casa: CASA_TESTE, ...opcoes });

const hoje = '2026-12-18';
const valido = {
  nome: '  Maria   da Silva ',
  email: 'Maria@Exemplo.com',
  telefone: '(82) 99999-1234',
  observacoes: '',
  dataInicio: '2026-12-20',
  dataFim: '2026-12-27',
  hospedes: { adultos: 2, criancas: 1, bebes: 0 },
  consentimento: true,
};

test('aceita um pedido válido e normaliza os campos', () => {
  const { ok, dados } = validarPedidoReserva(valido, { hoje });
  assert.equal(ok, true);
  assert.equal(dados.nome, 'Maria da Silva');
  assert.equal(dados.email, 'maria@exemplo.com');
  assert.equal(dados.telefoneDigitos, '82999991234');
  assert.deepEqual(dados.hospedes, { adultos: 2, criancas: 1, bebes: 0 });
});

test('rejeita campos de contato inválidos', () => {
  const { ok, erros } = validarPedidoReserva(
    { ...valido, nome: 'A', email: 'sem-arroba', telefone: '1234' },
    { hoje }
  );
  assert.equal(ok, false);
  assert.ok(erros.nome);
  assert.ok(erros.email);
  assert.ok(erros.telefone);
});

test('rejeita datas no passado, invertidas, inválidas ou longas demais', () => {
  const casos = [
    { dataInicio: '2026-12-17', dataFim: '2026-12-20' },
    { dataInicio: '2026-12-20', dataFim: '2026-12-20' },
    { dataInicio: '2026-12-22', dataFim: '2026-12-20' },
    { dataInicio: '2026-02-30', dataFim: '2026-03-02' },
    { dataInicio: '2026-12-20', dataFim: '2027-03-01' },
    { dataInicio: '2029-01-01', dataFim: '2029-01-05' },
    { dataInicio: new Date().toISOString(), dataFim: '2026-12-27' },
  ];
  for (const datas of casos) {
    const { ok, erros } = validarPedidoReserva({ ...valido, ...datas }, { hoje });
    assert.equal(ok, false, JSON.stringify(datas));
    assert.ok(erros.datas, JSON.stringify(datas));
  }
});

test('não quebra com corpo vazio ou tipos errados', () => {
  assert.equal(validarPedidoReserva(undefined, { hoje }).ok, false);
  assert.equal(validarPedidoReserva({ nome: 123, dataInicio: 5 }, { hoje }).ok, false);
});

test('exige o mínimo de noites do período (o maior entre as noites ocupadas)', () => {
  // Fora de temporada: mínimo padrão de 2
  assert.ok(validarPedidoReserva({ ...valido, dataInicio: '2027-06-10', dataFim: '2027-06-11' }, { hoje }).erros.datas);
  assert.equal(validarPedidoReserva({ ...valido, dataInicio: '2027-06-10', dataFim: '2027-06-12' }, { hoje }).ok, true);
  // Encostando no Réveillon (mínimo 3)
  const { erros } = validarPedidoReserva({ ...valido, dataInicio: '2026-12-29', dataFim: '2026-12-31' }, { hoje });
  assert.match(erros.datas, /mínima .* 3 noites/);
  assert.equal(validarPedidoReserva({ ...valido, dataInicio: '2026-12-29', dataFim: '2027-01-01' }, { hoje }).ok, true);
});

test('valida hóspedes (capacidade e ausência)', () => {
  const lotado = validarPedidoReserva({ ...valido, hospedes: { adultos: 9, criancas: 2, bebes: 0 } }, { hoje });
  assert.ok(lotado.erros.hospedes);
  const semHospedes = validarPedidoReserva({ ...valido, hospedes: undefined }, { hoje });
  assert.ok(semHospedes.erros.hospedes);
});
