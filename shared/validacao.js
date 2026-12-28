// shared/validacao.js
// Validação do pedido de reserva. O servidor sempre revalida — o front usa as mesmas regras
// apenas para dar feedback mais rápido.

import { isoValida, contarNoites, somarDias, JANELA_RESERVA_DIAS, MAX_NOITES } from './datas.js';
import { numeroComPais } from './telefone.js';
import { CASA } from './casa.js';
import { minimoNoitesPara, validarHospedes } from './precos.js';

const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const texto = (valor) => (typeof valor === 'string' ? valor.trim() : '');

/** Valida e normaliza só os dados de contato (o formulário usa enquanto a pessoa preenche). */
export function validarContato(corpo) {
  const erros = {};

  const nome = texto(corpo?.nome).replace(/\s+/g, ' ');
  const email = texto(corpo?.email).toLowerCase();
  const telefone = texto(corpo?.telefone);
  const telefoneDigitos = telefone.replace(/\D/g, '');
  const observacoes = texto(corpo?.observacoes);

  if (nome.length < 2) erros.nome = 'Informe seu nome.';
  else if (nome.length > 100) erros.nome = 'Nome muito longo.';

  if (!REGEX_EMAIL.test(email) || email.length > 254) erros.email = 'Informe um e-mail válido.';

  if (telefone.length > 30 || !numeroComPais(telefone)) {
    erros.telefone = 'Informe um WhatsApp com DDD (de outro país, comece com +).';
  }

  if (observacoes.length > 1000) erros.observacoes = 'Use no máximo 1000 caracteres.';

  if (corpo?.consentimento !== true) erros.consentimento = 'É preciso aceitar a política de privacidade.';

  return { erros, dados: { nome, email, telefone, telefoneDigitos, observacoes } };
}

/**
 * Valida e normaliza o corpo de um pedido de reserva.
 * @returns {{ ok: boolean, erros: Record<string,string>, dados: object }}
 */
export function validarPedidoReserva(corpo, { hoje, casa = CASA }) {
  const { erros, dados: contato } = validarContato(corpo);
  const dataInicio = texto(corpo?.dataInicio);
  const dataFim = texto(corpo?.dataFim);

  if (!isoValida(dataInicio) || !isoValida(dataFim)) {
    erros.datas = 'Datas inválidas.';
  } else if (dataInicio < hoje) {
    erros.datas = 'O check-in não pode ser no passado.';
  } else if (dataFim <= dataInicio) {
    erros.datas = 'O check-out precisa ser depois do check-in.';
  } else if (dataInicio > somarDias(hoje, JANELA_RESERVA_DIAS)) {
    erros.datas = 'Ainda não abrimos a agenda para esse período.';
  } else if (contarNoites(dataInicio, dataFim) > MAX_NOITES) {
    erros.datas = `O período máximo por pedido é de ${MAX_NOITES} noites.`;
  } else {
    const minimo = minimoNoitesPara(dataInicio, dataFim, casa);
    if (contarNoites(dataInicio, dataFim) < minimo) {
      erros.datas = `A estadia mínima para esse período é de ${minimo} noites.`;
    }
  }

  const { hospedes, erro: erroHospedes } = validarHospedes(corpo?.hospedes, casa);
  if (erroHospedes) erros.hospedes = erroHospedes;

  return {
    ok: Object.keys(erros).length === 0,
    erros,
    dados: { ...contato, dataInicio, dataFim, hospedes },
  };
}
