// Testes dos handlers da API com o Google Agenda e o Resend simulados.
// (Ficam fora de /api porque todo .js lá dentro vira um endpoint na Vercel.)
import { test, mock, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { hojeIso, somarDias } from '../shared/datas.js';
import { CASA_SIMPLES } from './fixtures/casaTeste.js';

const estado = { eventos: [], inseridos: [], consultas: [], falharGoogle: false, salvo: null, planilha: null, agenda: [] };

mock.module(new URL('../api/_lib/google.js', import.meta.url).href, {
  exports: {
    credenciaisGooglePresentes: () => true,
    listarEventos: async (intervalo) => {
      if (estado.falharGoogle) throw new Error('Google fora do ar');
      estado.consultas.push(intervalo);
      return estado.eventos;
    },
    listarAgenda: async () => {
      if (estado.falharGoogle) throw new Error('Google fora do ar');
      return estado.agenda;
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
const { default: paginaSinal } = await import('../api/sinal.js');
const { default: admin } = await import('../api/admin.js');
const { default: webhook } = await import('../api/webhook-mercadopago.js');
const { sessaoValida } = await import('../api/_lib/sessao.js');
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
  estado.agenda = [];
  emailsEnviados = [];
  for (const nome of ['GOOGLE_SHEETS_ID', 'RESEND_FROM_EMAIL', 'RESEND_REPLY_TO', 'TURNSTILE_SECRET_KEY', 'VERCEL_PROJECT_PRODUCTION_URL',
    'MERCADO_PAGO_ACCESS_TOKEN', 'MERCADO_PAGO_WEBHOOK_SECRET', 'CHAVE_PIX', 'ADMIN_SENHA']) {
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

/** Liga o Mercado Pago com uma API simulada. Devolve as cobranças criadas e as chaves dos e-mails. */
function ligarPix() {
  process.env.MERCADO_PAGO_ACCESS_TOKEN = 'token';
  process.env.MERCADO_PAGO_WEBHOOK_SECRET = 'segredo-mp';
  process.env.RESEND_FROM_EMAIL = 'Casa 210 <reservas@casa.exemplo>';
  const mp = { orders: new Map(), criadas: [], chavesEmail: [], falharCancelar: false };
  const resposta = (status, corpo) => ({ ok: status < 400, status, json: async () => corpo, text: async () => JSON.stringify(corpo) });
  globalThis.fetch = async (url, opcoes = {}) => {
    const { pathname, hostname } = new URL(url);
    if (hostname !== 'api.mercadopago.com') {
      emailsEnviados.push(JSON.parse(opcoes.body));
      mp.chavesEmail.push(opcoes.headers['Idempotency-Key']);
      return resposta(200, {});
    }
    const [, , , id, cancelar] = pathname.split('/');
    if (!id) {
      const corpo = JSON.parse(opcoes.body);
      const order = {
        ...corpo, id: `ORD${mp.orders.size + 1}`, status: 'action_required', status_detail: 'waiting_transfer',
        transactions: { payments: [{ payment_method: { id: 'pix', qr_code: '000201<pix>', qr_code_base64: 'aGk=' } }] },
      };
      mp.criadas.push({ corpo, chave: opcoes.headers['X-Idempotency-Key'] });
      mp.orders.set(order.id, order);
      return resposta(201, order);
    }
    const order = mp.orders.get(id);
    if (!order) return resposta(404, { erro: 'not found' });
    if (cancelar) {
      if (mp.falharCancelar || order.status !== 'action_required') return resposta(409, {});
      order.status = 'canceled';
    }
    return resposta(200, order);
  };
  mp.pagar = (id = 'ORD1') => Object.assign(mp.orders.get(id), { status: 'processed', status_detail: 'accredited' });
  return mp;
}

function avisoMp(id, { segredo = 'segredo-mp', type = 'order', assinarComo = id } = {}) {
  const v1 = createHmac('sha256', segredo).update(`id:${assinarComo};request-id:req-1;ts:1704908010;`).digest('hex');
  return chamar(webhook, {
    method: 'POST',
    query: { 'data.id': id, type },
    headers: { 'x-signature': `ts=1704908010,v1=${v1}`, 'x-request-id': 'req-1' },
    body: {},
  });
}

const paramsDoLink = (html) =>
  Object.fromEntries(new URL(html.match(/href="(https:\/\/casa\.exemplo\/api\/sinal[^"]+)"/)[1].replaceAll('&amp;', '&')).searchParams);

async function pedirSinal(mp, valor = '800') {
  const anfitriao = await criarPedido();
  const res = await decidir({ ...anfitriao, acao: 'sinal', valor });
  return { anfitriao, res, hospede: res.statusCode === 200 ? paramsDoLink(res.corpo) : null };
}
const verSinal = (query) => chamar(paginaSinal, { method: 'GET', query });

test('sinal: sem as chaves do Mercado Pago a opção não aparece nem funciona', async () => {
  const params = await criarPedido();
  assert.ok(!(await abrir(params)).corpo.includes('Pix'));
  assert.equal((await decidir({ ...params, acao: 'sinal', valor: '800' })).statusCode, 400);
  assert.match(estado.salvo.summary, /^⏳/);
});

test('sinal: gera a cobrança, avisa o hóspede e mostra o QR Code', async () => {
  const mp = ligarPix();
  const { anfitriao, res, hospede } = await pedirSinal(mp, '800,50');
  assert.match(res.corpo, /Aguardando o sinal/);
  assert.match(estado.salvo.summary, /^💠 Aguardando sinal/);

  const { corpo, chave } = mp.criadas[0];
  assert.equal(corpo.total_amount, '800.50');
  assert.equal(corpo.transactions.payments[0].amount, '800.50');
  assert.equal(corpo.transactions.payments[0].expiration_time, 'PT24H');
  assert.match(corpo.external_reference, /^[\w-]{1,64}$/);
  assert.ok(chave);

  const aoHospede = emailsEnviados.at(-1);
  assert.equal(aoHospede.to[0], 'maria@exemplo.com');
  assert.deepEqual(paramsDoLink(aoHospede.html), hospede);

  const pagina = await verSinal(hospede);
  assert.match(pagina.corpo, /data:image\/png;base64,aGk=/);
  assert.match(pagina.corpo, /000201&lt;pix&gt;/);
  assert.match(pagina.corpo, /R\$\s800,50/);
  assert.ok(!pagina.corpo.includes('99999-1234'), 'a página do hóspede não mostra contatos');

  // Clique repetido não gera outra cobrança
  await decidir({ ...anfitriao, acao: 'sinal', valor: '800' });
  assert.equal(mp.criadas.length, 1);
});

test('sinal: o link do hóspede não permite decidir, e o do anfitrião não abre a página do Pix', async () => {
  const { anfitriao, hospede } = await pedirSinal(ligarPix());
  assert.equal((await abrir(hospede)).statusCode, 403);
  assert.equal((await decidir({ ...hospede, acao: 'confirmar' })).statusCode, 403);
  assert.equal((await verSinal(anfitriao)).statusCode, 403);
});

test('sinal: valor inválido ou acima do total é recusado', async () => {
  const mp = ligarPix();
  const params = await criarPedido();
  for (const valor of ['', 'abc', '0', '-5', '1600.01', undefined, 'Infinity']) {
    assert.equal((await decidir({ ...params, acao: 'sinal', valor })).statusCode, 400, `valor ${valor}`);
  }
  assert.equal(mp.criadas.length, 0);
});

test('sinal: Pix pago confirma pelo webhook uma vez só', async () => {
  const mp = ligarPix();
  const { anfitriao, hospede } = await pedirSinal(mp);
  await avisoMp('ORD1');
  assert.match(estado.salvo.summary, /^💠/, 'aviso sem pagamento não confirma');

  mp.pagar();
  const antes = emailsEnviados.length;
  assert.equal((await avisoMp('ORD1')).statusCode, 200);
  assert.match(estado.salvo.summary, /^✅ Reserva: /);
  assert.match(estado.salvo.description, /Sinal de R\$\s800 pago via Pix/);
  assert.match(estado.salvo.description, /WhatsApp/, 'mantém o que já estava no evento');
  const novos = emailsEnviados.slice(antes);
  assert.deepEqual(novos.map((e) => e.to[0]).sort(), ['anfitriao@exemplo.com', 'maria@exemplo.com']);
  assert.match(novos.find((e) => e.to[0] === 'maria@exemplo.com').html, /Sinal pago/);
  assert.ok(mp.chavesEmail.slice(-2).every(Boolean));

  await avisoMp('ORD1');
  assert.equal(emailsEnviados.length, antes + 2);
  assert.match((await verSinal(hospede)).corpo, /Reserva confirmada/);
  assert.match((await decidir({ ...anfitriao, acao: 'recusar' })).corpo, /foi pago via Pix/);
  assert.ok(estado.salvo, 'reserva paga não é apagada pelo link');
});

test('sinal: a página do hóspede confirma mesmo se o webhook não chegar', async () => {
  const mp = ligarPix();
  const { hospede } = await pedirSinal(mp);
  assert.equal((await verSinal({ ...hospede, formato: 'json' })).corpo.estado, 'aguardando');
  mp.pagar();
  assert.equal((await verSinal({ ...hospede, formato: 'json' })).corpo.estado, 'pago');
  assert.match(estado.salvo.summary, /^✅/);
});

test('webhook: assinatura forjada -> 401; id em minúsculas, simulação e outros tópicos funcionam', async () => {
  const mp = ligarPix();
  await pedirSinal(mp);
  mp.pagar();
  assert.equal((await avisoMp('ORD1', { segredo: 'outro' })).statusCode, 401);
  assert.equal((await chamar(webhook, { method: 'POST', query: { 'data.id': 'ORD1', type: 'order' }, headers: {} })).statusCode, 401);
  assert.equal((await avisoMp('ORD1', { type: 'payment' })).statusCode, 200);
  assert.match(estado.salvo.summary, /^💠/);
  assert.equal((await avisoMp('123456')).statusCode, 200, 'simulação do painel');
  assert.equal((await avisoMp('ORD1', { assinarComo: 'ord1' })).statusCode, 200);
  assert.match(estado.salvo.summary, /^✅/);
});

test('webhook: Pix sem pedido ou com valor diferente alerta o anfitrião e não confirma', async () => {
  const mp = ligarPix();
  await pedirSinal(mp);
  mp.pagar().total_amount = '1.00';
  await avisoMp('ORD1');
  assert.match(estado.salvo.summary, /^💠/);
  assert.match(emailsEnviados.at(-1).subject, /precisa da sua atenção/);

  estado.salvo = null;
  assert.equal((await avisoMp('ORD1')).statusCode, 200);
  assert.match(emailsEnviados.at(-1).subject, /precisa da sua atenção/);

  // Cobrança de outro sistema na mesma conta: ignorada
  const antes = emailsEnviados.length;
  mp.orders.get('ORD1').external_reference = 'loja-9';
  await avisoMp('ORD1');
  assert.equal(emailsEnviados.length, antes);
});

test('webhook: Google fora do ar -> 500, para o Mercado Pago tentar de novo', async () => {
  const mp = ligarPix();
  await pedirSinal(mp);
  mp.pagar();
  const { salvo } = estado;
  Object.defineProperty(estado, 'salvo', { configurable: true, get() { throw new Error('fora do ar'); } });
  const res = await avisoMp('ORD1');
  Object.defineProperty(estado, 'salvo', { configurable: true, writable: true, enumerable: true, value: salvo });
  assert.equal(res.statusCode, 500);
});

test('sinal: recusar cancela o Pix antes; se o cancelamento falhar, nada muda', async () => {
  const mp = ligarPix();
  const { anfitriao, hospede } = await pedirSinal(mp);
  mp.falharCancelar = true;
  assert.equal((await decidir({ ...anfitriao, acao: 'recusar' })).statusCode, 502);
  assert.ok(estado.salvo);

  mp.falharCancelar = false;
  assert.match((await decidir({ ...anfitriao, acao: 'recusar' })).corpo, /Pedido recusado/);
  assert.equal(mp.orders.get('ORD1').status, 'canceled');
  assert.equal(estado.salvo, null);
  assert.equal((await verSinal(hospede)).statusCode, 404);
});

test('sinal: confirmar sem esperar cancela o Pix, e o hóspede vê a reserva confirmada', async () => {
  const mp = ligarPix();
  const { anfitriao, hospede } = await pedirSinal(mp);
  await decidir({ ...anfitriao, acao: 'confirmar' });
  assert.equal(mp.orders.get('ORD1').status, 'canceled');
  assert.match((await verSinal(hospede)).corpo, /não é preciso pagar/);
});

test('sinal: Pix expirado pode ser gerado de novo, com outra chave', async () => {
  const mp = ligarPix();
  const { anfitriao, hospede } = await pedirSinal(mp);
  mp.orders.get('ORD1').status = 'canceled';
  assert.match((await verSinal(hospede)).corpo, /expirou/);
  assert.match((await abrir(anfitriao)).corpo, /Gerar um novo Pix/);
  await decidir({ ...anfitriao, acao: 'sinal', valor: '800' });
  assert.equal(mp.criadas.length, 2);
  assert.notEqual(mp.criadas[0].chave, mp.criadas[1].chave);
  mp.pagar('ORD2');
  await avisoMp('ORD2');
  assert.match(estado.salvo.summary, /^✅/);
});

test('sinal: página, e-mail e mensagem no idioma do hóspede', async () => {
  ligarPix();
  await chamar(reservar, pedido({ idioma: 'en' }));
  const aoAnfitriao = emailsEnviados.find((e) => e.to[0] === 'anfitriao@exemplo.com');
  const params = Object.fromEntries(
    new URL(aoAnfitriao.html.match(/href="(https:\/\/casa\.exemplo\/api\/solicitacao[^"]+)"/)[1].replaceAll('&amp;', '&')).searchParams
  );
  assert.match((await abrir(params)).corpo, /exige conta em banco brasileiro/);
  const res = await decidir({ ...params, acao: 'sinal', valor: '800' });
  assert.match(res.corpo, /pay%20the%20R%24800%20deposit/);
  assert.match(emailsEnviados.at(-1).html, /Pay with Pix/);
  assert.match((await verSinal(paramsDoLink(res.corpo))).corpo, /<html lang="en-US">[\s\S]*Pay the deposit to confirm/);
});

const mensagemWhatsApp = (html) => new URL(html.match(/href="(https:\/\/wa\.me[^"]+)"/)[1].replaceAll('&amp;', '&')).searchParams.get('text');

test('sinal manual: com CHAVE_PIX, o WhatsApp abre com a chave e 50% do total, sem mudar o pedido', async () => {
  process.env.CHAVE_PIX = 'chave@exemplo.com';
  const res = await abrir(await criarPedido());
  const texto = mensagemWhatsApp(res.corpo);
  assert.match(texto, /sinal de R\$\s?800 via Pix em até 24 horas/);
  assert.match(texto, /\nchave@exemplo\.com\n/);
  assert.match(estado.salvo.summary, /^⏳/);
});

test('sinal manual: o Pix automático substitui o botão da chave', async () => {
  process.env.CHAVE_PIX = 'chave@exemplo.com';
  ligarPix();
  const { corpo } = await abrir(await criarPedido());
  assert.ok(!corpo.includes('chave%40exemplo.com'));
  assert.match(corpo, /value="sinal"/);
});

test('sinal no cartão: monta a mensagem com o link e mantém o pedido pendente', async () => {
  const params = await criarPedido();
  const res = await decidir({ ...params, acao: 'cartao', valor: '800', link: 'https://mpago.la/abc?x="><script>' });
  assert.equal(res.statusCode, 200);
  assert.ok(!res.corpo.includes('"><script>'));
  assert.match(mensagemWhatsApp(res.corpo), /R\$\s?800 no cartão[\s\S]*https:\/\/mpago\.la\/abc/);
  assert.match(estado.salvo.summary, /^⏳/);
});

test('sinal no cartão: recusa link que não é https e valor acima do total', async () => {
  const params = await criarPedido();
  for (const extra of [{ valor: '800', link: 'javascript:alert(1)' }, { valor: '800', link: '' }, { valor: '1601', link: 'https://mpago.la/a' }]) {
    assert.equal((await decidir({ ...params, acao: 'cartao', ...extra })).statusCode, 400);
  }
});

test('sinal no cartão: com um Pix automático em aberto, não cobra duas vezes', async () => {
  const { anfitriao } = await pedirSinal(ligarPix(), '800');
  const res = await decidir({ ...anfitriao, acao: 'cartao', valor: '800', link: 'https://mpago.la/a' });
  assert.match(res.corpo, /Aguardando o sinal/);
  assert.ok(!res.corpo.includes('mpago.la'));
});

test('sinal manual e cartão: mensagens no idioma do hóspede', async () => {
  process.env.CHAVE_PIX = 'chave@exemplo.com';
  for (const [idioma, pix, cartao] of [['en', /Pix key:/, /by card within 24 hours/], ['es', /Clave Pix:/, /con tarjeta/]]) {
    emailsEnviados.length = 0;
    await chamar(reservar, pedido({ idioma }));
    const link = emailsEnviados[0].html.match(/href="(https:\/\/casa\.exemplo\/api\/solicitacao[^"]+)"/)[1].replaceAll('&amp;', '&');
    const params = Object.fromEntries(new URL(link).searchParams);
    assert.match(mensagemWhatsApp((await abrir(params)).corpo), pix);
    const res = await decidir({ ...params, acao: 'cartao', valor: '800', link: 'https://mpago.la/a' });
    assert.match(mensagemWhatsApp(res.corpo), cartao);
  }
});

const SENHA = 'senha-da-casa-210';
const noPainel = (body, cookie) =>
  chamar(admin, { method: body ? 'POST' : 'GET', headers: { ...(cookie ? { cookie } : {}) }, body });
async function entrarNoPainel() {
  process.env.ADMIN_SENHA = SENHA;
  const res = await noPainel({ acao: 'entrar', senha: SENHA });
  assert.equal(res.statusCode, 200);
  return res.headers['Set-Cookie'].split(';')[0];
}

test('painel: sem senha configurada, ou curta demais, fica desligado', async () => {
  assert.equal((await noPainel({ acao: 'entrar', senha: '' })).statusCode, 503);
  process.env.ADMIN_SENHA = 'curta';
  assert.equal((await noPainel({ acao: 'entrar', senha: 'curta' })).statusCode, 503);
});

test('painel: sem sessão nada é lido nem alterado', async () => {
  process.env.ADMIN_SENHA = SENHA;
  estado.salvo = { id: 'evt1', extendedProperties: { private: { tipo: 'bloqueio' } } };
  const futuro = Math.floor(Date.now() / 1000) + 9999;
  for (const cookie of [undefined, 'casa210_admin=', `casa210_admin=${futuro}.${'a'.repeat(64)}`, `casa210_admin=${futuro}`]) {
    const lista = await noPainel(undefined, cookie);
    assert.equal(lista.statusCode, 401);
    assert.equal(lista.corpo.itens, undefined);
    assert.equal((await noPainel({ acao: 'bloquear', de: amanha, ate: amanha }, cookie)).statusCode, 401);
    assert.equal((await noPainel({ acao: 'desbloquear', id: 'evt1' }, cookie)).statusCode, 401);
  }
  for (const senha of ['errada', '', undefined, [SENHA]]) {
    const res = await noPainel({ acao: 'entrar', senha });
    assert.equal(res.statusCode, 401);
    assert.equal(res.headers['Set-Cookie'], undefined);
  }
  assert.equal(estado.inseridos.length, 0);
  assert.ok(estado.salvo);
});

test('painel: o cookie é protegido, vence e deixa de valer quando a senha muda', async () => {
  process.env.ADMIN_SENHA = SENHA;
  const { headers } = await noPainel({ acao: 'entrar', senha: SENHA });
  assert.match(headers['Set-Cookie'], /HttpOnly; Secure; SameSite=Strict/);
  const cookie = headers['Set-Cookie'].split(';')[0];
  assert.equal((await noPainel(undefined, `outro=1; ${cookie}`)).statusCode, 200);
  assert.equal(sessaoValida({ headers: { cookie } }, Date.now() + 31 * 86_400_000), false);
  process.env.ADMIN_SENHA = 'outra-senha-da-casa';
  assert.equal((await noPainel(undefined, cookie)).statusCode, 401);
});

test('painel: muitas tentativas de senha do mesmo IP são barradas', async () => {
  process.env.ADMIN_SENHA = SENHA;
  const tentar = (senha) => chamar(admin, { method: 'POST', headers: { 'x-real-ip': '203.0.113.77' }, body: { acao: 'entrar', senha } });
  for (let i = 0; i < 8; i++) assert.equal((await tentar('errada')).statusCode, 401);
  assert.equal((await tentar(SENHA)).statusCode, 429);
});

test('painel: lista pedidos, reservas, eventos manuais e bloqueios em ordem, sem os passados', async () => {
  const cookie = await entrarNoPainel();
  const hoje = hojeIso();
  const evento = (id, summary, de, ate, dados, extra) => ({
    id, summary, start: { date: somarDias(hoje, de) }, end: { date: somarDias(hoje, ate) },
    ...(dados ? { extendedProperties: { private: dados } } : {}), ...extra,
  });
  estado.agenda = [
    evento('bloq', '🚫 Bloqueado: pintura', 20, 22, { tipo: 'bloqueio', motivo: 'pintura' }),
    evento('manual', 'Prima Ana', 15, 17),
    evento('ok', '✅ Reserva: Bia', 10, 12, { situacao: 'confirmada', nome: 'Bia', telefone: '(82) 99999-1234' }),
    evento('novo', '⏳ Solicitação: Caio', 5, 7, { situacao: 'pendente', nome: 'Caio', total: 'R$ 1.600' }),
    evento('renomeado', 'Combinado com Duda', 8, 9, { situacao: 'pendente', nome: 'Duda' }),
    evento('sai-hoje', 'Léo', -3, 0),
    evento('passado', 'Antigo', -5, -1),
    evento('livre', 'Lembrete', 1, 2, null, { transparency: 'transparent' }),
  ];
  const { corpo, headers } = await noPainel(undefined, cookie);
  assert.equal(headers['Cache-Control'], 'no-store');
  assert.deepEqual(corpo.itens.map(({ id, tipo }) => [id, tipo]), [
    ['sai-hoje', 'manual'], ['novo', 'pendente'], ['renomeado', 'manual'], ['ok', 'confirmada'], ['manual', 'manual'], ['bloq', 'bloqueio'],
  ]);
  const [, novo, renomeado, ok] = corpo.itens;
  assert.match(novo.linkDecisao, /^https:\/\/casa\.exemplo\/api\/solicitacao\?id=novo&t=/);
  assert.equal(renomeado.titulo, 'Combinado com Duda');
  assert.equal(ok.linkDecisao, null);
  assert.equal(ok.whatsapp, '5582999991234');
});

test('painel: bloquear fecha as noites escolhidas para o site', async () => {
  const cookie = await entrarNoPainel();
  const ate = somarDias(amanha, 2);
  assert.equal((await noPainel({ acao: 'bloquear', de: amanha, ate, motivo: '  pintura\n da sala ' }, cookie)).statusCode, 201);
  const [evento] = estado.inseridos;
  assert.equal(evento.summary, '🚫 Bloqueado: pintura da sala');
  assert.deepEqual([evento.start.date, evento.end.date], [amanha, somarDias(amanha, 3)]);

  estado.eventos = [evento];
  assert.equal((await chamar(reservar, pedido())).statusCode, 409);
  assert.equal((await noPainel({ acao: 'bloquear', de: ate, ate }, cookie)).statusCode, 409);
  // O dia seguinte ao bloqueio continua livre
  const depois = somarDias(amanha, 3);
  assert.equal((await noPainel({ acao: 'bloquear', de: depois, ate: depois }, cookie)).statusCode, 201);
});

test('painel: recusa datas inválidas, passadas ou invertidas', async () => {
  const cookie = await entrarNoPainel();
  const ontem = somarDias(hojeIso(), -1);
  for (const [de, ate] of [[ontem, amanha], [somarDias(amanha, 2), amanha], ['2027-02-30', '2027-03-01'], [amanha, undefined], [amanha, somarDias(amanha, 900)]]) {
    assert.equal((await noPainel({ acao: 'bloquear', de, ate }, cookie)).statusCode, 400);
  }
  assert.equal(estado.inseridos.length, 0);
});

test('painel: liberar apaga só bloqueios, nunca uma reserva', async () => {
  const cookie = await entrarNoPainel();
  await criarPedido();
  assert.equal((await noPainel({ acao: 'desbloquear', id: 'evt1' }, cookie)).statusCode, 403);
  assert.ok(estado.salvo);

  await noPainel({ acao: 'bloquear', de: amanha, ate: amanha }, cookie);
  assert.equal((await noPainel({ acao: 'desbloquear', id: 'evt1' }, cookie)).statusCode, 200);
  assert.equal(estado.salvo, null);
  assert.equal((await noPainel({ acao: 'desbloquear', id: 'evt1' }, cookie)).statusCode, 404);
});

test('painel: Google fora do ar -> 502, sem fingir que a agenda está vazia', async () => {
  const cookie = await entrarNoPainel();
  estado.falharGoogle = true;
  const res = await noPainel(undefined, cookie);
  assert.equal(res.statusCode, 502);
  assert.equal(res.corpo.itens, undefined);
});
