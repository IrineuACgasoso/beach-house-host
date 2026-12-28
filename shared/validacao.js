// shared/validacao.js
// Validação do pedido de reserva. O servidor sempre revalida — o front usa as mesmas regras
// apenas para dar feedback mais rápido.

import { isoValida, contarNoites, somarDias, JANELA_RESERVA_DIAS, MAX_NOITES } from './datas.js';
import { numeroComPais } from './telefone.js';
import { CASA } from './casa.js';
import { textosComuns } from './textos.js';
import { minimoNoitesPara, validarHospedes } from './precos.js';

const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const texto = (valor) => (typeof valor === 'string' ? valor.trim() : '');

/** Valida e normaliza só os dados de contato (o formulário usa enquanto a pessoa preenche). */
export function validarContato(corpo, idioma) {
  const mensagens = textosComuns(idioma).validacao;
  const erros = {};

  const nome = texto(corpo?.nome).replace(/\s+/g, ' ');
  const email = texto(corpo?.email).toLowerCase();
  const telefone = texto(corpo?.telefone);
  const telefoneDigitos = telefone.replace(/\D/g, '');
  const observacoes = texto(corpo?.observacoes);

  if (nome.length < 2) erros.nome = mensagens.nomeCurto;
  else if (nome.length > 100) erros.nome = mensagens.nomeLongo;

  if (!REGEX_EMAIL.test(email) || email.length > 254) erros.email = mensagens.email;

  if (telefone.length > 30 || !numeroComPais(telefone)) {
    erros.telefone = mensagens.telefone;
  }

  if (observacoes.length > 1000) erros.observacoes = mensagens.observacoes;

  if (corpo?.consentimento !== true) erros.consentimento = mensagens.consentimento;

  return { erros, dados: { nome, email, telefone, telefoneDigitos, observacoes } };
}

/**
 * Valida e normaliza o corpo de um pedido de reserva.
 * @returns {{ ok: boolean, erros: Record<string,string>, dados: object }}
 */
export function validarPedidoReserva(corpo, { hoje, casa = CASA, idioma }) {
  const mensagens = textosComuns(idioma).validacao;
  const { erros, dados: contato } = validarContato(corpo, idioma);
  const dataInicio = texto(corpo?.dataInicio);
  const dataFim = texto(corpo?.dataFim);

  if (!isoValida(dataInicio) || !isoValida(dataFim)) {
    erros.datas = mensagens.datas;
  } else if (dataInicio < hoje) {
    erros.datas = mensagens.passado;
  } else if (dataFim <= dataInicio) {
    erros.datas = mensagens.ordem;
  } else if (dataInicio > somarDias(hoje, JANELA_RESERVA_DIAS)) {
    erros.datas = mensagens.janela;
  } else if (contarNoites(dataInicio, dataFim) > MAX_NOITES) {
    erros.datas = mensagens.maximo(MAX_NOITES);
  } else {
    const minimo = minimoNoitesPara(dataInicio, dataFim, casa);
    if (contarNoites(dataInicio, dataFim) < minimo) {
      erros.datas = mensagens.minimo(minimo);
    }
  }

  const { hospedes, erro: erroHospedes } = validarHospedes(corpo?.hospedes, casa, idioma);
  if (erroHospedes) erros.hospedes = erroHospedes;

  return {
    ok: Object.keys(erros).length === 0,
    erros,
    dados: { ...contato, dataInicio, dataFim, hospedes },
  };
}
