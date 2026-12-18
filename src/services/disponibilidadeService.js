// src/services/disponibilidadeService.js
// Busca as noites ocupadas pela nossa API (que lê o Google Agenda no servidor).

export async function buscarDatasReservadas() {
  const resposta = await fetch('/api/disponibilidade', { headers: { Accept: 'application/json' } });
  const tipo = resposta.headers.get('content-type') || '';

  if (!resposta.ok || !tipo.includes('application/json')) {
    throw new Error(`Disponibilidade indisponível (HTTP ${resposta.status})`);
  }

  const { datasOcupadas } = await resposta.json();
  return Array.isArray(datasOcupadas) ? datasOcupadas : [];
}
