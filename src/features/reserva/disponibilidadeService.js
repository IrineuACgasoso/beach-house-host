// Busca as noites ocupadas e os preços em vigor pela nossa API (que lê o Google no servidor).

export async function buscarDisponibilidade() {
  const resposta = await fetch('/api/disponibilidade', { headers: { Accept: 'application/json' } });
  const tipo = resposta.headers.get('content-type') || '';

  if (!resposta.ok || !tipo.includes('application/json')) {
    throw new Error(`Disponibilidade indisponível (HTTP ${resposta.status})`);
  }

  const { datasOcupadas, casa } = await resposta.json();
  if (!Array.isArray(datasOcupadas) || !casa) throw new Error('Resposta de disponibilidade incompleta');
  return { datasOcupadas, casa };
}
