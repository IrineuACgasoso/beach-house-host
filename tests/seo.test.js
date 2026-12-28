import test from 'node:test';
import assert from 'node:assert/strict';
import { dadosEstruturados, urlDoSite } from '../vite/seo.js';
import { AVALIACOES, LOCALIZACAO } from '../src/data/conteudo.js';

test('endereço do site: SITE_URL, depois o domínio da Vercel, depois o padrão', () => {
  assert.equal(urlDoSite({ SITE_URL: 'https://casa.com/', VERCEL_PROJECT_PRODUCTION_URL: 'x.app' }), 'https://casa.com');
  assert.equal(urlDoSite({ VERCEL_PROJECT_PRODUCTION_URL: 'x.app' }), 'https://x.app');
  assert.match(urlDoSite({}), /^https:\/\//);
});

test('dados estruturados: imagens absolutas, ponto aproximado e nada inventado', () => {
  const dados = dadosEstruturados('https://casa.com', ['assets/pool.webp']);
  assert.deepEqual(dados.image, ['https://casa.com/og.jpg', 'https://casa.com/assets/pool.webp']);
  assert.equal(dados.latitude, LOCALIZACAO.latitude);
  assert.equal(dados.address.streetAddress, undefined);
  if (AVALIACOES.length === 0) assert.equal(dados.aggregateRating, undefined);
});
