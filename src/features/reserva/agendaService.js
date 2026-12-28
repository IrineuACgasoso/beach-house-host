import { dataParaIso } from '../../../shared/datas.js';

/** Erro com o código e os erros por campo devolvidos pela API. */
export class ErroReserva extends Error {
  constructor(mensagem, { status, codigo, campos, casa } = {}) {
    super(mensagem);
    this.name = 'ErroReserva';
    this.status = status;
    this.codigo = codigo;
    this.campos = campos || {};
    this.casa = casa; // preços novos, quando codigo === 'PRECO_ALTERADO'
  }
}

/** textos: `formulario` do idioma atual (mensagens para quando a API não responde) */
export const enviarSolicitacaoReserva = async ({ dataInicio, dataFim, ...contato }, textos) => {
  let resposta;
  try {
    resposta = await fetch('/api/reservar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      // Datas como 'AAAA-MM-DD': o dia escolhido é o dia gravado, em qualquer fuso.
      body: JSON.stringify({ ...contato, dataInicio: dataParaIso(dataInicio), dataFim: dataParaIso(dataFim) }),
    });
  } catch {
    throw new ErroReserva(textos.semConexao);
  }

  const dados = await resposta.json().catch(() => ({}));

  if (!resposta.ok) {
    throw new ErroReserva(dados.erro || textos.erroEnvio, {
      status: resposta.status,
      codigo: dados.codigo,
      campos: dados.campos,
      casa: dados.casa,
    });
  }

  return dados;
};
