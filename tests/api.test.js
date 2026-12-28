// Testes dos handlers da API com o Google Agenda e o Resend simulados.
// (Ficam fora de /api porque todo .js lá dentro vira um endpoint na Vercel.)
import { test, mock, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { hojeIso, somarDias } from '../shared/datas.js';
import { CASA_SIMPLES } from './fixtures/casaTeste.js';

const estado = { eventos: [], inseridos: [], consultas: [], falharGoogle: false, salvo: null, planilha: null };

mock.module(new URL('../api/_lib/google.js', import.meta.url).href, {
  exports: {
    credenciaisGooglePresentes: () => true,
    listarEventos: async (intervalo) => {
      if (estado.falharGoogle) throw new Error('Google fora do ar');
      estado.consultas.push(intervalo);
      return estado.eventos;
    },
    lerPlanilha: async () => {
      if (!estado.planilha) throw new Error('Planilha inacessível');
      return estado.planilha;
    },
    inserirEvento: async (evento) => {
      estado.inseridos.push(evento);
      estado.salvo = { id: 'evt1', status: 'confirmed', ...evento };
      return { id: 'evt1' };
    },
    obterEvento: async () => {
      if (!estado.salvo) throw Object.assign(new Error('Not Found'), { status: 404 });
      return estado.salvo;
    },
    atualizarEvento: async (id, campos) => {
      estado.salvo = {
        ...estado.salvo,
        ...campos,
        extendedProperties: {
          private: { ...estado.salvo.extendedProperties.private, ...campos.extendedProperties?.private },
        },
      };
    },
    apagarEvento: async () => {
      estado.salvo = null;
    },
  },
});

// Preços fixos (diária 500, limpeza 100, 4 incluídos, extra 50) e sem temporadas/mínimo,
// para o resultado não depender da data em que os testes rodam.
mock.module(new URL('../shared/casa.js', import.meta.url).href, {
  exports: { CASA: CASA_SIMPLES },
});

const { default: reservar } = await import('../api/reservar.js');
const { default: solicitacao } = await import('../api/solicitacao.js');
const { casaAtual } = await import('../api/_lib/casa.js');
const { default: disponibilidade } = await import('../api/disponibilidade.js');

function respostaFalsa() {
  return {
    statusCode: 200,
    headers: {},
    corpo: undefined,
    setHeader(k, v) { this.headers[k] = v; },
    status(c) { this.statusCode = c; return this; },
    json(b) { this.corpo = b; return this; },
    send(b) { this.corpo = b; return this; },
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
    consentimento: true,
    totalEstimado: 1600, // 3 × 500 + limpeza 100
    ...extra,
  },
});

let emailsEnviados;
beforeEach(() => {
  estado.eventos = [];
  estado.inseridos = [];
  estado.consultas = [];
  estado.salvo = null;
  estado.falharGoogle = false;
  estado.planilha = null;
  emailsEnviados = [];
  for (const nome of ['GOOGLE_SHEETS_ID', 'RESEND_FROM_EMAIL', 'RESEND_REPLY_TO', 'TURNSTILE_SECRET_KEY', 'VERCEL_PROJECT_PRODUCTION_URL']) {
    delete process.env[nome];
  }
  process.env.RESERVA_SECRET = 'segredo-de-teste-com-mais-de-32-caracteres';
  process.env.SITE_URL = 'https://casa.exemplo';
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

test('reservar: sem aceitar a política de privacidade -> 400', async () => {
  const res = await chamar(reservar, pedido({ consentimento: undefined }));
  assert.equal(res.statusCode, 400);
  assert.ok(res.corpo.campos.consentimento);
});

test('reservar: muitas tentativas do mesmo IP -> 429, sem afetar os outros', async () => {
  const comIp = (ip) => ({ ...pedido(), headers: { 'x-real-ip': ip } });
  for (let i = 0; i < 8; i++) assert.equal((await chamar(reservar, comIp('1.1.1.1'))).statusCode, 201);
  assert.equal((await chamar(reservar, comIp('1.1.1.1'))).statusCode, 429);
  assert.equal((await chamar(reservar, comIp('2.2.2.2'))).statusCode, 201);
});

test('reservar: com Turnstile ligado, exige token válido', async () => {
  process.env.TURNSTILE_SECRET_KEY = 'secreta';
  const emails = globalThis.fetch;
  globalThis.fetch = async (url, opcoes) => {
    if (!String(url).includes('turnstile')) return emails(url, opcoes);
    return { json: async () => ({ success: JSON.parse(opcoes.body).response === 'bom' }) };
  };
  assert.equal((await chamar(reservar, pedido())).statusCode, 403);
  assert.equal((await chamar(reservar, pedido({ turnstileToken: 'ruim' }))).statusCode, 403);
  assert.equal(estado.inseridos.length, 0);
  assert.equal((await chamar(reservar, pedido({ turnstileToken: 'bom' }))).statusCode, 201);

  globalThis.fetch = async () => { throw new Error('sem rede'); };
  assert.equal((await chamar(reservar, pedido({ turnstileToken: 'bom' }))).statusCode, 503);
  assert.equal(estado.inseridos.length, 1);
});

test('reservar: hóspede só recebe e-mail com domínio próprio, e sem as observações', async () => {
  const sem = await chamar(reservar, pedido());
  assert.equal(sem.corpo.emailEnviado, false);
  assert.equal(emailsEnviados.length, 1);

  process.env.RESEND_FROM_EMAIL = 'Casa 210 <reservas@casa.exemplo>';
  const com = await chamar(reservar, pedido({ nome: 'Maria Compre-ja', observacoes: 'propaganda' }));
  assert.equal(com.corpo.emailEnviado, true);
  const aoHospede = emailsEnviados.find((e) => e.to[0] === 'maria@exemplo.com');
  assert.match(aoHospede.html, /não é uma reserva confirmada/);
  assert.ok(!aoHospede.html.includes('propaganda') && !aoHospede.html.includes('Compre-ja'));
});

/** Cria um pedido e devolve os parâmetros do link enviado ao anfitrião. */
async function criarPedido() {
  await chamar(reservar, pedido());
  const [, link] = emailsEnviados[0].html.match(/href="(https:\/\/casa\.exemplo\/api\/solicitacao[^"]+)"/);
  return Object.fromEntries(new URL(link.replaceAll('&amp;', '&')).searchParams);
}
const abrir = (query) => chamar(solicitacao, { method: 'GET', query });
const decidir = (body) => chamar(solicitacao, { method: 'POST', body });

test('solicitacao: abrir o link só mostra o pedido, sem alterar nada', async () => {
  const params = await criarPedido();
  const antes = structuredClone(estado.salvo);
  const res = await abrir({ ...params, acao: 'recusar' });
  assert.equal(res.statusCode, 200);
  assert.match(res.corpo, /Confirmar reserva/);
  assert.ok(!res.corpo.includes('<b>Silva'), 'nome deve ser escapado');
  assert.deepEqual(estado.salvo, antes);
});

test('solicitacao: assinatura errada ou de outro pedido -> 403', async () => {
  const params = await criarPedido();
  for (const ruim of [{ ...params, t: 'x' }, { ...params, id: 'evt2' }, { id: params.id }, {}, { ...params, t: ['a'] }]) {
    assert.equal((await abrir(ruim)).statusCode, 403);
    assert.equal((await decidir({ ...ruim, acao: 'recusar' })).statusCode, 403);
  }
  assert.ok(estado.salvo);
  delete process.env.RESERVA_SECRET;
  assert.equal((await abrir(params)).statusCode, 403);
});

test('solicitacao: confirmar atualiza o evento e depois não deixa recusar', async () => {
  const params = await criarPedido();
  const res = await decidir({ ...params, acao: 'confirmar' });
  assert.match(res.corpo, /Reserva confirmada/);
  assert.match(res.corpo, /wa\.me\/5582999991234/);
  assert.match(estado.salvo.summary, /^✅ Reserva: /);
  assert.equal(estado.salvo.extendedProperties.private.situacao, 'confirmada');

  assert.match((await decidir({ ...params, acao: 'recusar' })).corpo, /já resolvido/);
  assert.ok(estado.salvo);
});

test('solicitacao: evento renomeado à mão pelo anfitrião não pode ser apagado pelo link', async () => {
  const params = await criarPedido();
  estado.salvo.summary = 'Maria - confirmada';
  assert.match((await decidir({ ...params, acao: 'recusar' })).corpo, /já resolvido/);
  assert.ok(estado.salvo);
});

test('solicitacao: recusar apaga o evento; corpo como string também funciona', async () => {
  const params = await criarPedido();
  const res = await decidir(new URLSearchParams({ ...params, acao: 'recusar' }).toString());
  assert.match(res.corpo, /Pedido recusado/);
  assert.equal(estado.salvo, null);
  assert.equal((await abrir(params)).statusCode, 404);
});

test('solicitacao: avisa o hóspede por e-mail quando há domínio, e a falha não desfaz a decisão', async () => {
  const params = await criarPedido();
  process.env.RESEND_FROM_EMAIL = 'Casa 210 <reservas@casa.exemplo>';
  globalThis.fetch = async () => ({ ok: false, status: 500, text: async () => 'erro' });
  const res = await decidir({ ...params, acao: 'confirmar' });
  assert.equal(res.statusCode, 200);
  assert.match(res.corpo, /ainda não foi avisado/);
  assert.match(estado.salvo.summary, /^✅/);
});

test('idioma: erros, e-mail e aviso de decisão saem no idioma do hóspede; o anfitrião lê em português', async () => {
  const ruim = await chamar(reservar, pedido({ idioma: 'en', email: 'x' }));
  assert.match(ruim.corpo.campos.email, /valid email/);
  assert.match((await chamar(reservar, pedido({ idioma: 'xx', email: 'x' }))).corpo.campos.email, /e-mail válido/);

  process.env.RESEND_FROM_EMAIL = 'Casa 210 <reservas@casa.exemplo>';
  assert.equal((await chamar(reservar, pedido({ idioma: 'en' }))).statusCode, 201);
  const aoAnfitriao = emailsEnviados.find((e) => e.to[0] === 'anfitriao@exemplo.com');
  const aoHospede = emailsEnviados.find((e) => e.to[0] === 'maria@exemplo.com');
  assert.match(aoAnfitriao.html, /usou o site em inglês/);
  assert.match(aoAnfitriao.html, /Total estimado/);
  assert.match(aoHospede.subject, /We received your booking request/);
  assert.match(aoHospede.html, /2 adults, 1 infant/);
  assert.match(aoHospede.html, /R\$1,600/);
  assert.match(estado.inseridos[0].description, /2 adultos, 1 bebê/);

  const [, link] = aoAnfitriao.html.match(/href="(https:\/\/casa\.exemplo\/api\/solicitacao[^"]+)"/);
  const params = Object.fromEntries(new URL(link.replaceAll('&amp;', '&')).searchParams);
  const res = await decidir({ ...params, acao: 'confirmar' });
  assert.match(res.corpo, /Reserva confirmada/);
  assert.match(res.corpo, /Your%20booking%20at%20Casa%20210/);
  assert.match(emailsEnviados.at(-1).html, /Booking confirmed/);
  assert.match(emailsEnviados.at(-1).html, /2 adults, 1 infant/);
});

const PLANILHA = [
  [['Diária', 700], ['Taxa de limpeza', 0], ['Hóspedes incluídos', 4], ['Valor por hóspede extra', 50], ['Mínimo de noites', 2]],
  [['Nome', 'De', 'Até', 'Diária', 'Mínimo']],
];

test('planilha: site e pedido usam os preços dela, e o 409 devolve os valores novos', async () => {
  process.env.GOOGLE_SHEETS_ID = 'planilha-1';
  estado.planilha = PLANILHA;
  const publica = await chamar(disponibilidade, { method: 'GET' });
  assert.equal(publica.corpo.casa.precos.diaria, 700);
  assert.deepEqual(Object.keys(publica.corpo.casa).sort(), ['minimoNoites', 'precos', 'temporadas']);

  const antigo = await chamar(reservar, pedido({ totalEstimado: 1600 }));
  assert.equal(antigo.corpo.codigo, 'PRECO_ALTERADO');
  assert.equal(antigo.corpo.casa.precos.diaria, 700);
  assert.equal((await chamar(reservar, pedido({ totalEstimado: 2100 }))).statusCode, 201);
  assert.ok((await chamar(reservar, pedido({ dataFim: somarDias(amanha, 1) }))).corpo.campos.datas, 'mínimo da planilha');
});

test('planilha com erro: nada de preço do código; sem leitura boa, responde 502', async () => {
  process.env.GOOGLE_SHEETS_ID = 'planilha-2';
  assert.equal((await chamar(disponibilidade, { method: 'GET' })).statusCode, 502);
  assert.equal((await chamar(reservar, pedido())).statusCode, 502);
  assert.equal(estado.inseridos.length, 0);

  estado.planilha = PLANILHA;
  assert.equal((await casaAtual(0)).precos.diaria, 700);
  estado.planilha = [[['Diária', 'oitocentos']], []];
  assert.equal((await casaAtual(120_000)).precos.diaria, 700, 'mantém a última leitura boa');
});
