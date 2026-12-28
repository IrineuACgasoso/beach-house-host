// Confere que o conteúdo editável da página continua completo depois de uma edição.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { ANFITRIAO, AVALIACOES, COMODIDADES, PERGUNTAS, QUARTOS } from '../src/data/conteudo.js';
import { VERSAO_POLITICA, urlPolitica } from '../shared/privacidade.js';
import { IDIOMAS, localizar } from '../shared/idiomas.js';
import { TEXTOS_COMUNS } from '../shared/textos.js';
import { TEXTOS } from '../src/i18n/criarIdioma.js';
import { META } from '../src/i18n/meta.js';
import * as conteudo from '../src/data/conteudo.js';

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
  for (const idioma of IDIOMAS) {
    const comodidades = localizar(COMODIDADES, idioma).flatMap(({ itens }) => itens.map(({ texto }) => texto));
    const perguntas = localizar(PERGUNTAS, idioma).map(({ pergunta }) => pergunta);
    assert.equal(new Set(comodidades).size, comodidades.length);
    assert.equal(new Set(perguntas).size, perguntas.length);
  }
});

test('avaliações e anfitrião, quando preenchidos, têm os campos obrigatórios', () => {
  for (const { autor, data, origem, nota, texto } of AVALIACOES) {
    assert.ok(autor && data && origem && texto);
    assert.ok(nota >= 1 && nota <= 5);
  }
  if (ANFITRIAO) assert.ok(ANFITRIAO.nome);
});

test('a versão da política gravada no pedido é a mesma da página publicada', () => {
  for (const idioma of IDIOMAS) {
    const html = readFileSync(new URL(`../public${urlPolitica(idioma)}`, import.meta.url), 'utf8');
    assert.ok(html.includes(`datetime="${VERSAO_POLITICA}"`), idioma);
  }
});

/** Lista "caminho: tipo" de cada texto, para comparar dois idiomas. */
const formato = (valor, caminho = '') =>
  valor && typeof valor === 'object'
    ? Object.keys(valor).sort().flatMap((chave) => formato(valor[chave], `${caminho}.${chave}`))
    : [`${caminho}: ${typeof valor}`];

test('traduções: inglês e espanhol têm exatamente os mesmos textos do português', () => {
  for (const dicionario of [TEXTOS, TEXTOS_COMUNS, META]) {
    for (const idioma of IDIOMAS) assert.deepEqual(formato(dicionario[idioma]), formato(dicionario.pt), idioma);
  }
});

test('traduções: todo texto { pt, en, es } do conteúdo está completo', () => {
  const conferir = (valor, caminho) => {
    if (!valor || typeof valor !== 'object') return;
    if ('pt' in valor) {
      for (const idioma of IDIOMAS) assert.ok(valor[idioma], `falta "${idioma}" em ${caminho}`);
      return;
    }
    for (const [chave, item] of Object.entries(valor)) conferir(item, `${caminho}.${chave}`);
  };
  conferir({ ...conteudo }, 'conteudo');
});
