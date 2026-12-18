// src/services/agendaService.js
import { dataParaIso } from '../../shared/datas.js';

/** Erro com o código e os erros por campo devolvidos pela API. */
export class ErroReserva extends Error {
  constructor(mensagem, { status, codigo, campos } = {}) {
    super(mensagem);
    this.name = 'ErroReserva';
    this.status = status;
    this.codigo = codigo;
    this.campos = campos || {};
  }
}

export const enviarSolicitacaoReserva = async ({ dataInicio, dataFim, ...contato }) => {
  let resposta;
  try {
    resposta = await fetch('/api/reservar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      // Datas como 'AAAA-MM-DD': o dia escolhido é o dia gravado, em qualquer fuso.
      body: JSON.stringify({ ...contato, dataInicio: dataParaIso(dataInicio), dataFim: dataParaIso(dataFim) }),
    });
  } catch {
    throw new ErroReserva('Sem conexão. Verifique sua internet e tente novamente.');
  }

  const dados = await resposta.json().catch(() => ({}));

  if (!resposta.ok) {
    throw new ErroReserva(dados.erro || 'Não foi possível enviar seu pedido. Tente novamente.', {
      status: resposta.status,
      codigo: dados.codigo,
      campos: dados.campos,
    });
  }

  return dados;
};
