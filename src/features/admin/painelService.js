// Conversa com /api/admin. O cookie da sessão vai sozinho: o navegador não deixa a página lê-lo.
async function chamar(corpo) {
  let resposta;
  let dados;
  try {
    resposta = await fetch('/api/admin', corpo && {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(corpo),
    });
    dados = await resposta.json();
  } catch {
    throw new Error('Sem resposta do servidor. Verifique sua internet e tente de novo.');
  }
  if (!resposta.ok) throw Object.assign(new Error(dados.erro || 'Não deu certo. Tente de novo.'), { status: resposta.status });
  return dados;
}

export const buscarAgenda = () => chamar();
export const entrar = (senha) => chamar({ acao: 'entrar', senha });
export const sair = () => chamar({ acao: 'sair' });
export const bloquear = (dados) => chamar({ acao: 'bloquear', ...dados });
export const desbloquear = (id) => chamar({ acao: 'desbloquear', id });
