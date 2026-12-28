// Testes dos handlers da API com o Google Agenda e o Resend simulados.
// (Ficam fora de /api porque todo .js lá dentro vira um endpoint na Vercel.)
import { test, mock, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { hojeIso, somarDias } from '../shared/datas.js';
import { CASA_SIMPLES } from './fixtures/casaTeste.js';

const estado = { eventos: [], inseridos: [], consultas: [], falharGoogle: false };

mock.module(new URL('../api/_lib/google.js', import.meta.url).href, {
  exports: {
    credenciaisGooglePresentes: () => true,
    listarEventos: async (intervalo) => {
      if (estado.falharGoogle) throw new Error('Google fora do ar');
      estado.consultas.push(intervalo);
      return estado.eventos;
    },
    inserirEvento: async (evento) => {
      estado.inseridos.push(evento);
      return { id: 'evt1' };
    },
  },
});

// Preços fixos (diária 500, limpeza 100, 4 incluídos, extra 50) e sem temporadas/mínimo,
// para o resultado não depender da data em que os testes rodam.
mock.module(new URL('../shared/casa.js', import.meta.url).href, {
  exports: { CASA: CASA_SIMPLES },
});

const { default: reservar } = await import('../api/reservar.js');
const { default: disponibilidade } = await import('../api/disponibilidade.js');

function respostaFalsa() {
  return {
    statusCode: 200,
    headers: {},
    corpo: undefined,
    setHeader(k, v) { this.headers[k] = v; },
    status(c) { this.statusCode = c; return this; },
    json(b) { this.corpo = b; return this; },
  };
}

async function chamar(handler, req) {
  const res = respostaFalsa();
  await handler(req, res);
  return res;
}

const amanha = somarDias(hojeIso(), 1);
const pedido = (extra = {}) => ({
  method: 'POST',
  body: {
    nome: 'Maria <b>Silva</b>',
    email: 'maria@exemplo.com',
    telefone: '(82) 99999-1234',
    observacoes: '<script>alert(1)</script>',
    dataInicio: amanha,
    dataFim: somarDias(amanha, 3),
    hospedes: { adultos: 2, criancas: 0, bebes: 1 },
    totalEstimado: 1600, // 3 × 500 + limpeza 100
    ...extra,
  },
});

let emailsEnviados;
beforeEach(() => {
  estado.eventos = [];
  estado.inseridos = [];
  estado.consultas = [];
  estado.falharGoogle = false;
  emailsEnviados = [];
  process.env.RESEND_API_KEY = 'teste';
  process.env.RESEND_TO_EMAIL = 'anfitriao@exemplo.com';
  globalThis.fetch = async (url, opcoes) => {
    emailsEnviados.push(JSON.parse(opcoes.body));
    return { ok: true, status: 200, text: async () => '' };
  };
});

test('reservar: rejeita método diferente de POST', async () => {
  const res = await chamar(reservar, { method: 'GET' });
  assert.equal(res.statusCode, 405);
});

test('reservar: pedido válido cria solicitação pendente e notifica com HTML escapado', async () => {
  const res = await chamar(reservar, pedido());
  assert.equal(res.statusCode, 201);
  assert.equal(estado.inseridos.length, 1);

  const evento = estado.inseridos[0];
  assert.match(evento.summary, /^⏳ Solicitação: /);
  assert.deepEqual(evento.start, { date: amanha });
  assert.deepEqual(evento.end, { date: somarDias(amanha, 3) });

  assert.equal(emailsEnviados.length, 1);
  const html = emailsEnviados[0].html;
  assert.ok(!html.includes('<script>'), 'observações devem ser escapadas');
  assert.ok(html.includes('&lt;script&gt;'));
  assert.ok(html.includes('https://wa.me/5582999991234'));
  assert.equal(emailsEnviados[0].reply_to, 'maria@exemplo.com');

  // Hóspedes e valores calculados no servidor
  assert.match(evento.description, /2 adultos, 1 bebê/);
  assert.match(evento.description, /Total estimado: R\$\s1\.600/);
  assert.match(html, /Total estimado/);
  assert.match(emailsEnviados[0].subject, /R\$\s1\.600/);
});

test('reservar: total diferente do servidor (preço mudou) -> 409 sem inserir', async () => {
  const res = await chamar(reservar, pedido({ totalEstimado: 999 }));
  assert.equal(res.statusCode, 409);
  assert.equal(res.corpo.codigo, 'PRECO_ALTERADO');
  assert.equal(res.corpo.total, 1600);
  assert.equal(estado.inseridos.length, 0);
});

test('reservar: sem totalEstimado o servidor usa o próprio cálculo', async () => {
  const res = await chamar(reservar, pedido({ totalEstimado: undefined }));
  assert.equal(res.statusCode, 201);
});

test('reservar: acima da capacidade -> 400', async () => {
  const res = await chamar(reservar, pedido({ hospedes: { adultos: 11, criancas: 0, bebes: 0 } }));
  assert.equal(res.statusCode, 400);
  assert.ok(res.corpo.campos.hospedes);
  assert.equal(estado.inseridos.length, 0);
});

test('reservar: dados inválidos -> 400 com erros por campo, sem tocar na agenda', async () => {
  const res = await chamar(reservar, pedido({ email: 'x', dataFim: amanha }));
  assert.equal(res.statusCode, 400);
  assert.ok(res.corpo.campos.email);
  assert.ok(res.corpo.campos.datas);
  assert.equal(estado.consultas.length, 0);
  assert.equal(estado.inseridos.length, 0);
});

test('reservar: corpo como string JSON também funciona; string inválida -> 400', async () => {
  const ok = await chamar(reservar, { method: 'POST', body: JSON.stringify(pedido().body) });
  assert.equal(ok.statusCode, 201);
  const ruim = await chamar(reservar, { method: 'POST', body: '{nao é json' });
  assert.equal(ruim.statusCode, 400);
});

test('reservar: honeypot preenchido finge sucesso e não cria nada', async () => {
  const res = await chamar(reservar, pedido({ website: 'http://spam' }));
  assert.equal(res.statusCode, 200);
  assert.equal(estado.inseridos.length, 0);
  assert.equal(emailsEnviados.length, 0);
});

test('reservar: conflito com reserva existente -> 409 sem inserir', async () => {
  estado.eventos = [{ start: { date: somarDias(amanha, 2) }, end: { date: somarDias(amanha, 5) } }];
  const res = await chamar(reservar, pedido());
  assert.equal(res.statusCode, 409);
  assert.equal(res.corpo.codigo, 'DATAS_INDISPONIVEIS');
  assert.equal(estado.inseridos.length, 0);
});

test('reservar: check-out no dia de check-in de outra reserva é permitido', async () => {
  estado.eventos = [{ start: { date: somarDias(amanha, 3) }, end: { date: somarDias(amanha, 6) } }];
  const res = await chamar(reservar, pedido());
  assert.equal(res.statusCode, 201);
});

test('reservar: falha no e-mail NÃO vira erro (o pedido já foi salvo)', async () => {
  globalThis.fetch = async () => ({ ok: false, status: 500, text: async () => 'erro' });
  const res = await chamar(reservar, pedido());
  assert.equal(res.statusCode, 201);
  assert.equal(estado.inseridos.length, 1);
});

test('reservar: Google fora do ar -> 502', async () => {
  estado.falharGoogle = true;
  const res = await chamar(reservar, pedido());
  assert.equal(res.statusCode, 502);
});

test('disponibilidade: devolve só datas, com cache', async () => {
  estado.eventos = [
    { start: { date: amanha }, end: { date: somarDias(amanha, 2) } },
    { start: { date: '2000-01-01' }, end: { date: '2000-01-03' } },
  ];
  const res = await chamar(disponibilidade, { method: 'GET' });
  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.corpo.datasOcupadas, [amanha, somarDias(amanha, 1)]);
  assert.match(res.headers['Cache-Control'], /s-maxage=60/);
});

test('disponibilidade: Google fora do ar -> 502', async () => {
  estado.falharGoogle = true;
  const res = await chamar(disponibilidade, { method: 'GET' });
  assert.equal(res.statusCode, 502);
});
