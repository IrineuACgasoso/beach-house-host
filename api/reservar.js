// api/reservar.js
// POST { nome, email, telefone, observacoes, dataInicio: 'AAAA-MM-DD', dataFim: 'AAAA-MM-DD',
//        hospedes: { adultos, criancas, bebes }, consentimento: true, idioma?: 'pt'|'en'|'es', totalEstimado?, turnstileToken?, website }
//
// 1. Valida tudo no servidor (o front nunca é confiável): contato, datas, mínimo de noites e capacidade.
// 2. Recalcula o orçamento com os preços em vigor (api/_lib/casa.js) — o valor do navegador nunca é usado. Se o total que o
//    hóspede viu for diferente (página aberta antes de uma mudança de preço), responde 409.
// 3. Confere na agenda se as noites continuam livres (409 se não).
// 4. Cria o evento como SOLICITAÇÃO pendente, com hóspedes e valores.
// 5. Avisa o anfitrião (e o hóspede, se houver domínio de e-mail) — se falhar, o pedido continua válido.
// Antes de tudo isso: honeypot, limite por IP e Turnstile barram robôs.
import { credenciaisGooglePresentes, listarEventos, inserirEvento } from './_lib/google.js';
import { casaAtual, configuracaoPublica } from './_lib/casa.js';
import { gerarTemplateEmailReserva } from './_lib/templateEmail.js';
import { gerarEmailHospede } from './_lib/emailHospede.js';
import { enviarEmail, podeEscreverAoHospede } from './_lib/email.js';
import { ipDaRequisicao, passouDoLimite } from './_lib/limite.js';
import { linkDecisao } from './_lib/links.js';
import { verificarTurnstile } from './_lib/turnstile.js';
import { hojeIso, contarNoites, eventosParaDatasOcupadas, intervaloConflita, isoParaBrasileiro } from '../shared/datas.js';
import { validarPedidoReserva } from '../shared/validacao.js';
import { numeroComPais } from '../shared/telefone.js';
import { VERSAO_POLITICA } from '../shared/privacidade.js';
import { calcularOrcamento, descreverHospedes, formatarMoeda } from '../shared/precos.js';
import { normalizarIdioma } from '../shared/idiomas.js';
import { textosComuns } from '../shared/textos.js';

const NOME_IDIOMA = { en: 'inglês', es: 'espanhol' }; // português não precisa de aviso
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

async function notificarAnfitriao(dados, orcamento, idEvento) {
  const { RESEND_API_KEY, RESEND_TO_EMAIL } = process.env;
  if (!RESEND_API_KEY || !RESEND_TO_EMAIL) {
    console.warn('⚠️ RESEND_API_KEY/RESEND_TO_EMAIL ausentes: e-mail de notificação não enviado.');
    return;
  }
  await enviarEmail({
    para: RESEND_TO_EMAIL,
    responderPara: dados.email,
    assunto: `⏳ Nova solicitação: ${dados.nome} · ${isoParaBrasileiro(dados.dataInicio)} a ${isoParaBrasileiro(dados.dataFim)} · ${formatarMoeda(orcamento.total)}`,
    html: gerarTemplateEmailReserva({
      ...dados,
      orcamento,
      idiomaHospede: NOME_IDIOMA[dados.idioma],
      linkWhatsAppDoCliente: `https://wa.me/${numeroComPais(dados.telefone)}`,
      linkDecisao: linkDecisao(idEvento),
    }),
  });
}

/** @returns {Promise<boolean>} true se o hóspede recebeu a cópia do pedido */
async function avisarHospede(dados, orcamento) {
  if (!podeEscreverAoHospede()) return false;
  const { assunto, html } = gerarEmailHospede('recebido', {
    ...dados,
    orcamento,
    hospedesTexto: descreverHospedes(dados.hospedes, dados.idioma),
  });
  await enviarEmail({ para: dados.email, assunto, html, responderPara: process.env.RESEND_REPLY_TO });
  return true;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ erro: 'Método não permitido' });
  }

  const corpo = lerCorpo(req);
  const idioma = normalizarIdioma(corpo?.idioma);
  const mensagens = textosComuns(idioma).api;

  if (!credenciaisGooglePresentes()) {
    console.error('❌ Credenciais do Google ausentes.');
    return res.status(500).json({ erro: mensagens.configuracao });
  }

  if (!corpo || typeof corpo !== 'object') {
    return res.status(400).json({ erro: mensagens.invalida });
  }

  // Honeypot: campo invisível que só robôs preenchem. Fingimos sucesso e não fazemos nada.
  if (corpo.website) {
    return res.status(200).json({ sucesso: true });
  }

  const ip = ipDaRequisicao(req);
  if (passouDoLimite(ip)) {
    return res.status(429).json({
      erro: mensagens.limite,
      codigo: 'MUITAS_TENTATIVAS',
    });
  }

  let casa;
  try {
    casa = await casaAtual();
  } catch (error) {
    console.error('❌ Preços indisponíveis:', error.message);
    return res.status(502).json({ erro: mensagens.registro });
  }

  const { ok, erros, dados: validados } = validarPedidoReserva(corpo, { hoje: hojeIso(), casa, idioma });
  const dados = { ...validados, idioma };
  if (!ok) {
    return res.status(400).json({ erro: mensagens.dados, codigo: 'DADOS_INVALIDOS', campos: erros });
  }

  try {
    if (!(await verificarTurnstile(corpo.turnstileToken, ip))) {
      return res.status(403).json({
        erro: mensagens.robo,
        codigo: 'VERIFICACAO_FALHOU',
      });
    }
  } catch (error) {
    console.error('❌ Turnstile fora do ar:', error.message);
    return res.status(503).json({ erro: mensagens.verificacaoForaDoAr });
  }

  const orcamento = calcularOrcamento(dados, casa);
  const totalEstimado = corpo.totalEstimado;
  if (typeof totalEstimado === 'number' && totalEstimado !== orcamento.total) {
    return res.status(409).json({
      erro: mensagens.precoAlterado(formatarMoeda(orcamento.total, idioma)),
      codigo: 'PRECO_ALTERADO',
      total: orcamento.total,
      casa: configuracaoPublica(casa), // o site atualiza a tela sem recarregar
    });
  }

  let idEvento;
  try {
    // Confere conflito com qualquer evento existente no período
    const eventos = await listarEventos({ inicioIso: dados.dataInicio, fimIso: dados.dataFim });
    const ocupadas = eventosParaDatasOcupadas(eventos);
    if (intervaloConflita(dados.dataInicio, dados.dataFim, ocupadas)) {
      return res.status(409).json({
        erro: mensagens.indisponiveis,
        codigo: 'DATAS_INDISPONIVEIS',
      });
    }

    const noites = contarNoites(dados.dataInicio, dados.dataFim);
    const evento = await inserirEvento({
      summary: `⏳ Solicitação: ${dados.nome}`,
      description: [
        `📅 ${noites} ${noites === 1 ? 'noite' : 'noites'}`,
        `👥 ${descreverHospedes(dados.hospedes)}`,
        `💰 Total estimado: ${formatarMoeda(orcamento.total)}`,
        `📞 WhatsApp: ${dados.telefone}`,
        `✉️ E-mail: ${dados.email}`,
        ...(NOME_IDIOMA[idioma] ? [`🌐 Usou o site em ${NOME_IDIOMA[idioma]}`] : []),
        `📝 Obs: ${dados.observacoes || 'Nenhuma'}`,
        `🔒 Aceitou a política de privacidade (versão ${VERSAO_POLITICA})`,
        '',
        'Pedido feito pelo site. Confirme com o hóspede e renomeie o evento; se recusar, apague-o.',
      ].join('\n'),
      start: { date: dados.dataInicio },
      end: { date: dados.dataFim }, // fim exclusivo: o dia de check-out fica livre
      colorId: COR_PENDENTE,
      // Lido pela página de confirmar/recusar (api/solicitacao.js)
      extendedProperties: {
        private: {
          situacao: 'pendente',
          nome: dados.nome,
          email: dados.email,
          telefone: dados.telefone,
          hospedes: descreverHospedes(dados.hospedes),
          total: formatarMoeda(orcamento.total),
          // Para escrever ao hóspede no idioma dele ao confirmar ou recusar
          idioma,
          grupo: JSON.stringify(dados.hospedes),
          valorTotal: String(orcamento.total),
        },
      },
    });
    idEvento = evento?.id;
    console.log(`✅ Solicitação criada: ${dados.dataInicio} → ${dados.dataFim}`);
  } catch (error) {
    console.error('❌ Erro ao registrar a solicitação:', error.message);
    return res.status(502).json({ erro: mensagens.registro });
  }

  // A partir daqui o pedido já existe: falha no e-mail não pode virar erro para o hóspede.
  const [anfitriao, hospede] = await Promise.allSettled([
    notificarAnfitriao(dados, orcamento, idEvento),
    avisarHospede(dados, orcamento),
  ]);
  if (anfitriao.status === 'rejected') console.error('⚠️ Pedido salvo, mas o e-mail falhou:', anfitriao.reason.message);
  if (hospede.status === 'rejected') console.error('⚠️ Pedido salvo, mas o e-mail ao hóspede falhou:', hospede.reason.message);

  return res.status(201).json({ sucesso: true, emailEnviado: hospede.value === true });
}
