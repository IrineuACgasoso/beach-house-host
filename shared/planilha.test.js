import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lerConfiguracao } from './planilha.js';

const PRECOS = [
  ['Item', 'Valor'],
  ['Diária', 800],
  ['Taxa de limpeza', 'R$ 1.250,50'],
  ['hospedes incluidos', '6'],
  ['Valor por hóspede extra', 0],
  ['Mínimo de noites', 2],
];
const CABECALHO = ['Nome', 'De', 'Até', 'Diária', 'Mínimo de noites'];
const ler = (...linhas) => lerConfiguracao({ precos: PRECOS, temporadas: [CABECALHO, ...linhas] });

test('lê preços e temporadas, ignorando linhas vazias', () => {
  const casa = ler(
    ['Réveillon', '27/12', '1/1', '1.800', 5],
    [],
    ['', '', ''],
    ['Carnaval', '', '', 1500],
    ['Feriado', '02/04/2027', '03/04/2027', 900, '']
  );
  assert.deepEqual(casa, {
    minimoNoites: 2,
    precos: { diaria: 800, taxaLimpeza: 1250.5, hospedesIncluidos: 6, valorHospedeExtra: 0 },
    temporadas: [
      { nome: 'Réveillon', diaria: 1800, minimoNoites: 5, de: '12-27', ate: '01-01' },
      { nome: 'Carnaval', diaria: 1500, carnaval: true },
      { nome: 'Feriado', diaria: 900, de: '2027-04-02', ate: '2027-04-03' },
    ],
  });
});

test('valor estranho gera erro com a célula, em vez de preço errado', () => {
  assert.throws(() => ler(['Alta', '15/12', '28/02', 'mil']), /Temporadas D2/);
  assert.throws(() => ler(['Alta', '15/12', '28/02', 0]), /Temporadas D2/);
  assert.throws(() => ler(['Alta', '15/12', '28/02', '']), /Temporadas D2/);
  assert.throws(() => ler(['Alta', '15/12', '28/02', 900, 1.5]), /Temporadas E2/);
  assert.throws(() => ler(['Alta', '31/02', '28/02', 900]), /Temporadas B2/);
  assert.throws(() => ler(['Alta', '15/12', '', 900]), /Temporadas C2/);
  assert.throws(() => ler([], ['', '15/12', '28/02', 900]), /Temporadas A3/);
  assert.throws(() => ler(['Alta', '15/12', '28/02/2027', 900]), /linha 2/);
  assert.throws(() => ler(['Alta', '15/03/2027', '28/02/2027', 900]), /linha 2/);
  assert.throws(() => lerConfiguracao({ precos: PRECOS.slice(0, 5) }), /minimo de noites/);
  assert.throws(() => lerConfiguracao({ precos: [...PRECOS.slice(0, 1), ['Diária', '-5']] }), /Preços B2/);
});
