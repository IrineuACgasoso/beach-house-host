// api/reservar.js
// POST { nome, email, telefone, observacoes, dataInicio: 'AAAA-MM-DD', dataFim: 'AAAA-MM-DD',
//        hospedes: { adultos, criancas, bebes }, totalEstimado?, website }
//
// 1. Valida tudo no servidor (o front nunca é confiável): contato, datas, mínimo de noites e capacidade.
// 2. Recalcula o orçamento com shared/casa.js — o valor do navegador nunca é usado. Se o total que o
//    hóspede viu for diferente (página aberta antes de uma mudança de preço), responde 409.
// 3. Confere na agenda se as noites continuam livres (409 se não).
// 4. Cria o evento como SOLICITAÇÃO pendente, com hóspedes e valores.
// 5. Notifica o anfitrião por e-mail — se o e-mail falhar, o pedido continua válido.
import { credenciaisGooglePresentes, listarEventos, inserirEvento } from './_lib/google.js';
import { gerarTemplateEmailReserva } from './_lib/templateEmail.js';
import { hojeIso, contarNoites, eventosParaDatasOcupadas, intervaloConflita, isoParaBrasileiro } from '../shared/datas.js';
import { validarPedidoReserva } from '../shared/validacao.js';
import { calcularOrcamento, descreverHospedes, formatarMoeda } from '../shared/precos.js';

const COR_PENDENTE = '5'; // "Banana" (amarelo) no Google Agenda

function lerCorpo(req) {
  if (typeof req.body === 'string') {
    try {
      return JSON.parse(req.body);
    } catch {
      return null;
    }
  }
  return req.body ?? null;
}

/** Número com código do país, para o link do WhatsApp do hóspede. */
function linkWhatsApp(digitos) {
  const comPais = digitos.length <= 11 ? `55${digitos}` : digitos;
  return `https://wa.me/${comPais}`;
}

async function notificarAnfitriao(dados, orcamento) {
  const { RESEND_API_KEY, RESEND_TO_EMAIL } = process.env;
  if (!RESEND_API_KEY || !RESEND_TO_EMAIL) {
    console.warn('⚠️ RESEND_API_KEY/RESEND_TO_EMAIL ausentes: e-mail de notificação não enviado.');
    return;
  }

  const resposta = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: 'Casa 210 <onboarding@resend.dev>',
      to: [RESEND_TO_EMAIL],
      reply_to: dados.email,
      subject: `⏳ Nova solicitação: ${dados.nome} · ${isoParaBrasileiro(dados.dataInicio)} a ${isoParaBrasileiro(dados.dataFim)} · ${formatarMoeda(orcamento.total)}`,
      html: gerarTemplateEmailReserva({
        ...dados,
        orcamento,
        linkWhatsAppDoCliente: linkWhatsApp(dados.telefoneDigitos),
      }),
    }),
  });

  if (!resposta.ok) {
    throw new Error(`Resend respondeu ${resposta.status}: ${await resposta.text()}`);
  }
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ erro: 'Método não permitido' });
  }

  if (!credenciaisGooglePresentes()) {
    console.error('❌ Credenciais do Google ausentes.');
    return res.status(500).json({ erro: 'Falha na configuração do servidor.' });
  }

  const corpo = lerCorpo(req);
  if (!corpo || typeof corpo !== 'object') {
    return res.status(400).json({ erro: 'Requisição inválida.' });
  }

  // Honeypot: campo invisível que só robôs preenchem. Fingimos sucesso e não fazemos nada.
  if (corpo.website) {
    return res.status(200).json({ sucesso: true });
  }

  const { ok, erros, dados } = validarPedidoReserva(corpo, { hoje: hojeIso() });
  if (!ok) {
    return res.status(400).json({ erro: 'Confira os dados do formulário.', codigo: 'DADOS_INVALIDOS', campos: erros });
  }

  const orcamento = calcularOrcamento(dados);
  const totalEstimado = corpo.totalEstimado;
  if (typeof totalEstimado === 'number' && totalEstimado !== orcamento.total) {
    return res.status(409).json({
      erro: `Os valores dessas datas foram atualizados (total atual: ${formatarMoeda(orcamento.total)}). Recarregue a página para conferir.`,
      codigo: 'PRECO_ALTERADO',
      total: orcamento.total,
    });
  }

  try {
    // Confere conflito com qualquer evento existente no período
    const eventos = await listarEventos({ inicioIso: dados.dataInicio, fimIso: dados.dataFim });
    const ocupadas = eventosParaDatasOcupadas(eventos);
    if (intervaloConflita(dados.dataInicio, dados.dataFim, ocupadas)) {
      return res.status(409).json({
        erro: 'Essas datas acabaram de ficar indisponíveis. Escolha outro período.',
        codigo: 'DATAS_INDISPONIVEIS',
      });
    }

    const noites = contarNoites(dados.dataInicio, dados.dataFim);
    await inserirEvento({
      summary: `⏳ Solicitação: ${dados.nome}`,
      description: [
        `📅 ${noites} ${noites === 1 ? 'noite' : 'noites'}`,
        `👥 ${descreverHospedes(dados.hospedes)}`,
        `💰 Total estimado: ${formatarMoeda(orcamento.total)}`,
        `📞 WhatsApp: ${dados.telefone}`,
        `✉️ E-mail: ${dados.email}`,
        `📝 Obs: ${dados.observacoes || 'Nenhuma'}`,
        '',
        'Pedido feito pelo site. Confirme com o hóspede e renomeie o evento; se recusar, apague-o.',
      ].join('\n'),
      start: { date: dados.dataInicio },
      end: { date: dados.dataFim }, // fim exclusivo: o dia de check-out fica livre
      colorId: COR_PENDENTE,
    });
    console.log(`✅ Solicitação criada: ${dados.dataInicio} → ${dados.dataFim}`);
  } catch (error) {
    console.error('❌ Erro ao registrar a solicitação:', error.message);
    return res.status(502).json({ erro: 'Não conseguimos registrar seu pedido agora. Tente novamente em instantes.' });
  }

  // A partir daqui o pedido já existe: falha no e-mail não pode virar erro para o hóspede.
  try {
    await notificarAnfitriao(dados, orcamento);
    console.log('✉️ Anfitrião notificado.');
  } catch (error) {
    console.error('⚠️ Pedido salvo, mas o e-mail falhou:', error.message);
  }

  return res.status(201).json({ sucesso: true });
}
