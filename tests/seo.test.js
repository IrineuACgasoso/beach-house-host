import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dadosEstruturados, paginaDoIdioma, urlDoSite } from '../vite/seo.js';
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

test('página de cada idioma: textos, lang, canonical e dados estruturados próprios', () => {
  const modelo = readFileSync(new URL('../index.html', import.meta.url), 'utf8').replaceAll('%SITE_URL%', 'https://casa.com');
  const [pt, en, es] = ['pt', 'en', 'es'].map((idioma) => paginaDoIdioma(modelo, idioma, { site: 'https://casa.com', imagens: [] }));
  assert.match(pt, /<html lang="pt-BR">/);
  assert.match(en, /<html lang="en-US">/);
  assert.match(en, /rel="canonical" href="https:\/\/casa\.com\/en\/"/);
  assert.match(en, /og:url" content="https:\/\/casa\.com\/en\/"/);
  assert.match(en, /"name":"Private pool"/);
  assert.match(es, /<title>Casa 210 \| Casa de playa/);
  for (const html of [pt, en, es]) {
    assert.ok(!/%[A-Z_]+%/.test(html), 'sobrou marcador sem preencher');
    assert.match(html, /hreflang="es" href="https:\/\/casa\.com\/es\/"/);
  }
});
