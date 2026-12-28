// Confere que o conteúdo editável da página continua completo depois de uma edição.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { ANFITRIAO, AVALIACOES, COMODIDADES, PERGUNTAS, QUARTOS } from '../src/data/conteudo.js';
import { VERSAO_POLITICA } from '../shared/privacidade.js';

test('quartos: cada um tem camas e uma foto que existe', () => {
  const pasta = new URL('../src/assets/galeria/', import.meta.url);
  assert.ok(existsSync(pasta));
  const fotos = readdirSync(pasta).map((arquivo) => arquivo.replace(/\.\w+$/, ''));
  for (const quarto of QUARTOS) {
    assert.ok(quarto.camas.length > 0, quarto.nome);
    assert.ok(fotos.includes(quarto.foto), `foto "${quarto.foto}" não encontrada`);
  }
});

test('comodidades e perguntas não têm textos repetidos (são usados como chave)', () => {
  const comodidades = COMODIDADES.flatMap(({ itens }) => itens.map(({ texto }) => texto));
  const perguntas = PERGUNTAS.map(({ pergunta }) => pergunta);
  assert.equal(new Set(comodidades).size, comodidades.length);
  assert.equal(new Set(perguntas).size, perguntas.length);
});

test('avaliações e anfitrião, quando preenchidos, têm os campos obrigatórios', () => {
  for (const { autor, data, origem, nota, texto } of AVALIACOES) {
    assert.ok(autor && data && origem && texto);
    assert.ok(nota >= 1 && nota <= 5);
  }
  if (ANFITRIAO) assert.ok(ANFITRIAO.nome);
});

test('a versão da política gravada no pedido é a mesma da página publicada', () => {
  const html = readFileSync(new URL('../public/privacidade.html', import.meta.url), 'utf8');
  assert.ok(html.includes(`datetime="${VERSAO_POLITICA}"`));
});
