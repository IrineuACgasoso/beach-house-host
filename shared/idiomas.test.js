import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatarData, formatarDiaMes, formatarHora, idiomaDoCaminho, localizar } from './idiomas.js';

test('idioma pelo endereço, com português como padrão', () => {
  const casos = { '/': 'pt', '/en/': 'en', '/en': 'en', '/es/': 'es', '/fr/': 'pt', '/index.html': 'pt' };
  for (const [caminho, idioma] of Object.entries(casos)) assert.equal(idiomaDoCaminho(caminho), idioma, caminho);
});

test('datas e horas de cada idioma', () => {
  assert.deepEqual(['pt', 'en', 'es'].map((i) => formatarData('2027-01-12', i)), ['12/01/2027', '12 Jan 2027', '12/01/2027']);
  assert.deepEqual(['pt', 'en', 'es'].map((i) => formatarDiaMes('2027-01-12', i)), ['12/01', '12 Jan', '12/01']);
  assert.deepEqual(['pt', 'en', 'es'].map((i) => formatarHora('15:00', i)), ['15h', '3 pm', '15:00']);
  assert.deepEqual(['pt', 'en'].map((i) => formatarHora('14:30', i)), ['14h30', '2:30 pm']);
  assert.deepEqual(['00:00', '11:00', '12:00'].map((h) => formatarHora(h, 'en')), ['12 am', '11 am', '12 pm']);
});

test('localizar: troca em qualquer profundidade e usa português quando falta tradução', () => {
  const conteudo = { a: [{ texto: { pt: 'Oi', en: 'Hi' } }], n: 1, vazio: null, simples: 'Kitnet' };
  assert.deepEqual(localizar(conteudo, 'en'), { a: [{ texto: 'Hi' }], n: 1, vazio: null, simples: 'Kitnet' });
  assert.equal(localizar(conteudo, 'es').a[0].texto, 'Oi');
});
