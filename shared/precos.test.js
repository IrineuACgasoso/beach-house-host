import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  pascoa,
  noitesDeCarnaval,
  temporadaDaNoite,
  precoDaNoite,
  minimoNoitesPara,
  diariaAPartirDe,
  validarHospedes,
  descreverHospedes,
  formatarMoeda,
  calcularOrcamento,
} from './precos.js';
import { CASA } from './casa.js';
import { CASA_TESTE as casa } from '../tests/fixtures/casaTeste.js';

test('Páscoa e Carnaval são calculados para cada ano', () => {
  assert.equal(pascoa(2024), '2024-03-31');
  assert.equal(pascoa(2026), '2026-04-05');
  assert.equal(pascoa(2027), '2027-03-28');
  assert.equal(pascoa(2028), '2028-04-16');
  // Sexta a terça de Carnaval
  assert.deepEqual(noitesDeCarnaval(2027), { de: '2027-02-05', ate: '2027-02-09' });
  assert.deepEqual(noitesDeCarnaval(2028), { de: '2028-02-25', ate: '2028-02-29' });
});

test('temporada: primeira da lista vence, datas que viram o ano e períodos fixos', () => {
  assert.equal(temporadaDaNoite('2026-12-31', casa).nome, 'Réveillon');
  assert.equal(temporadaDaNoite('2027-01-01', casa).nome, 'Réveillon');
  assert.equal(temporadaDaNoite('2027-01-02', casa).nome, 'Alta');
  assert.equal(temporadaDaNoite('2027-02-07', casa).nome, 'Carnaval'); // dentro da Alta, mas Carnaval vem antes
  assert.equal(temporadaDaNoite('2027-02-10', casa).nome, 'Alta'); // quarta de cinzas
  assert.equal(temporadaDaNoite('2027-04-02', casa).nome, 'Feriado');
  assert.equal(temporadaDaNoite('2028-04-02', casa), null); // período fixo não repete
  assert.equal(temporadaDaNoite('2027-06-10', casa), null);
});

test('preço e mínimo por noite', () => {
  assert.deepEqual(precoDaNoite('2027-06-10', casa), { valor: 500, temporada: null });
  assert.deepEqual(precoDaNoite('2026-12-31', casa), { valor: 1500, temporada: 'Réveillon' });
  // Feriado sem mínimo próprio usa o mínimo padrão
  assert.equal(minimoNoitesPara('2027-04-02', '2027-04-03', casa), 2);
  // Estadia que encosta no Réveillon herda o mínimo maior
  assert.equal(minimoNoitesPara('2026-12-27', '2026-12-29', casa), 2);
  assert.equal(minimoNoitesPara('2026-12-27', '2026-12-31', casa), 3);
  // Só o check-in
  assert.equal(minimoNoitesPara('2027-02-06', null, casa), 4);
  assert.equal(diariaAPartirDe(casa), 500);
});

test('orçamento: diárias por temporada, hóspedes extras e limpeza', () => {
  const orcamento = calcularOrcamento(
    { dataInicio: '2026-12-29', dataFim: '2027-01-03', hospedes: { adultos: 5, criancas: 1, bebes: 1 } },
    casa
  );
  // Noites: 29 (Alta 700), 30, 31, 01 (Réveillon 1500), 02 (Alta 700)
  assert.equal(orcamento.noites, 5);
  assert.deepEqual(orcamento.linhas, [
    { temporada: 'Alta', valorNoite: 700, noites: 2, total: 1400 },
    { temporada: 'Réveillon', valorNoite: 1500, noites: 3, total: 4500 },
  ]);
  assert.equal(orcamento.subtotalDiarias, 5900);
  assert.equal(orcamento.mediaPorNoite, 1180);
  // 6 pagantes (bebê não conta) - 4 incluídos = 2 extras × 50 × 5 noites
  assert.equal(orcamento.hospedesExtras, 2);
  assert.equal(orcamento.taxaHospedesExtras, 500);
  assert.equal(orcamento.taxaLimpeza, 100);
  assert.equal(orcamento.total, 6500);
  assert.equal(orcamento.minimoNoites, 3);
});

test('hóspedes: capacidade, mínimo de 1 adulto, bebês e tipos inválidos', () => {
  assert.equal(validarHospedes({ adultos: 2, criancas: 0, bebes: 0 }, casa).erro, null);
  assert.equal(validarHospedes({ adultos: 8, criancas: 2, bebes: 2 }, casa).erro, null);
  assert.ok(validarHospedes({ adultos: 8, criancas: 3, bebes: 0 }, casa).erro);
  assert.ok(validarHospedes({ adultos: 0, criancas: 2, bebes: 0 }, casa).erro);
  assert.ok(validarHospedes({ adultos: 2, criancas: 0, bebes: 3 }, casa).erro);
  assert.ok(validarHospedes({ adultos: '2' }, casa).erro);
  assert.ok(validarHospedes({ adultos: 2.5 }, casa).erro);
  assert.ok(validarHospedes(undefined, casa).erro);
  assert.ok(validarHospedes({ adultos: 2, criancas: -1 }, casa).erro);
});

test('textos: hóspedes e moeda', () => {
  assert.equal(descreverHospedes({ adultos: 1, criancas: 0, bebes: 0 }), '1 adulto');
  assert.equal(descreverHospedes({ adultos: 2, criancas: 1, bebes: 2 }), '2 adultos, 1 criança, 2 bebês');
  assert.equal(formatarMoeda(1800).replace(/\s/g, ' '), 'R$ 1.800');
  assert.equal(formatarMoeda(99.5).replace(/\s/g, ' '), 'R$ 99,50');
});

test('a configuração real da casa é coerente', () => {
  const { capacidade, precos, minimoNoites, horarios, temporadas } = CASA;
  assert.ok(capacidade.maxHospedes >= 1 && capacidade.maxBebes >= 0);
  assert.ok(precos.diaria > 0 && precos.taxaLimpeza >= 0 && precos.valorHospedeExtra >= 0);
  assert.ok(Number.isInteger(minimoNoites) && minimoNoites >= 1);
  assert.match(horarios.checkIn, /^\d{2}:\d{2}$/);
  assert.match(horarios.checkOut, /^\d{2}:\d{2}$/);
  for (const t of temporadas) {
    assert.ok(t.nome, 'toda temporada precisa de nome');
    assert.ok(t.diaria > 0, `${t.nome}: diária inválida`);
    assert.ok(t.carnaval || (t.de && t.ate && t.de.length === t.ate.length), `${t.nome}: use de/ate no mesmo formato`);
    if (t.minimoNoites !== undefined) assert.ok(Number.isInteger(t.minimoNoites) && t.minimoNoites >= 1);
  }
});
