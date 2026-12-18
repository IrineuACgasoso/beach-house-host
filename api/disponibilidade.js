// api/disponibilidade.js
// GET -> { datasOcupadas: ['AAAA-MM-DD', ...] }
// Substitui a leitura direta do Google Agenda pelo navegador: a agenda pode ficar privada
// e nenhum dado de hóspede é exposto.
import { credenciaisGooglePresentes, listarEventos } from './_lib/google.js';
import { hojeIso, somarDias, eventosParaDatasOcupadas, JANELA_RESERVA_DIAS } from '../shared/datas.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ erro: 'Método não permitido' });
  }

  if (!credenciaisGooglePresentes()) {
    console.error('❌ Credenciais do Google ausentes (CLOUD_RESERVE_MANAGER_MAIL, GOOGLE_PRIVATE_KEY, GOOGLE_CALENDAR_ID).');
    return res.status(500).json({ erro: 'Falha na configuração do servidor.' });
  }

  try {
    const hoje = hojeIso();
    const fim = somarDias(hoje, JANELA_RESERVA_DIAS);
    const eventos = await listarEventos({ inicioIso: hoje, fimIso: fim });
    const datasOcupadas = eventosParaDatasOcupadas(eventos).filter((dia) => dia >= hoje && dia <= fim);

    // Cache curto na CDN da Vercel: a agenda é consultada no máximo ~1x por minuto.
    res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
    return res.status(200).json({ datasOcupadas, hoje, limite: fim });
  } catch (error) {
    console.error('❌ Erro ao consultar disponibilidade:', error.message);
    return res.status(502).json({ erro: 'Não foi possível consultar a agenda agora.' });
  }
}
