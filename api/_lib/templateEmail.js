// api/_lib/templateEmail.js
import { isoParaBrasileiro, contarNoites } from '../../shared/datas.js';
import { nomeTemporada, textosComuns } from '../../shared/textos.js';
import { descreverHospedes, formatarMoeda } from '../../shared/precos.js';

/** Escapa texto do usuário antes de colocá-lo no HTML do e-mail. */
export function escaparHtml(valor = '') {
  return String(valor)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export const VERDE = '#2C4C3B';
export const AREIA = '#C69C6D';
const AREIA_ESCURA = '#9A7346';

function linhaValor(rotulo, valor, destaque = false) {
  const estilo = destaque
    ? `font-weight: bold; color: ${VERDE}; font-size: 16px; border-top: 1px solid #e2e8f0; padding-top: 10px;`
    : '';
  return `
    <tr>
      <td style="padding: 4px 0; ${estilo}">${rotulo}</td>
      <td style="padding: 4px 0; text-align: right; ${estilo}">${valor}</td>
    </tr>`;
}

export function tabelaValores(orcamento, idioma = 'pt', titulo = 'Valores') {
  if (!orcamento) return '';
  const t = textosComuns(idioma);
  const moeda = (valor) => formatarMoeda(valor, idioma);
  const linhas = orcamento.linhas.map((l) =>
    linhaValor(
      `${moeda(l.valorNoite)} × ${t.noites(l.noites)}${l.temporada ? ` <span style="color: #94a3b8;">(${escaparHtml(nomeTemporada(l.temporada, idioma))})</span>` : ''}`,
      moeda(l.total)
    )
  );
  if (orcamento.taxaHospedesExtras > 0) {
    linhas.push(linhaValor(t.hospedesExtras(orcamento.hospedesExtras), moeda(orcamento.taxaHospedesExtras)));
  }
  if (orcamento.taxaLimpeza > 0) linhas.push(linhaValor(t.taxaLimpeza, moeda(orcamento.taxaLimpeza)));
  linhas.push(linhaValor(t.totalEstimado, moeda(orcamento.total), true));

  return `
        <h3 style="color: ${VERDE}; border-bottom: 1px solid #e2e8f0; padding-bottom: 8px; margin-top: 24px;">${titulo}</h3>
        <table role="presentation" style="width: 100%; border-collapse: collapse; font-size: 14px;">${linhas.join('')}
        </table>`;
}

export function gerarTemplateEmailReserva({ nome, dataInicio, dataFim, hospedes, orcamento, telefone, email, observacoes, linkWhatsAppDoCliente, linkDecisao, idiomaHospede }) {
  const noites = contarNoites(dataInicio, dataFim);
  const n = escaparHtml(nome);
  const obs = observacoes ? escaparHtml(observacoes).replace(/\n/g, '<br>') : 'Nenhuma observação enviada.';

  return `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 16px; overflow: hidden; background-color: #ffffff;">
      <div style="background-color: ${VERDE}; color: #ffffff; padding: 24px; text-align: center;">
        <p style="margin: 0; font-size: 12px; letter-spacing: 2px; text-transform: uppercase; color: ${AREIA};">Casa 210 · Maragogi</p>
        <h1 style="margin: 8px 0 0; font-size: 22px;">⏳ Nova solicitação de reserva</h1>
        <p style="margin: 6px 0 0; opacity: 0.85; font-size: 14px;">As datas já foram pré-bloqueadas na sua agenda.</p>
      </div>

      <div style="padding: 24px; color: #334155; line-height: 1.6; font-size: 15px;">
        <h3 style="color: ${VERDE}; border-bottom: 1px solid #e2e8f0; padding-bottom: 8px; margin-top: 0;">Estadia</h3>
        <p style="margin: 8px 0;"><strong>👤 Hóspede:</strong> ${n}</p>
        <p style="margin: 8px 0;"><strong>📅 Período:</strong>
          <span style="color: ${AREIA_ESCURA}; font-weight: bold;">${isoParaBrasileiro(dataInicio)}</span> até
          <span style="color: ${AREIA_ESCURA}; font-weight: bold;">${isoParaBrasileiro(dataFim)}</span>
          (${noites} ${noites === 1 ? 'noite' : 'noites'})
        </p>
        ${hospedes ? `<p style="margin: 8px 0;"><strong>👥 Hóspedes:</strong> ${escaparHtml(descreverHospedes(hospedes))}</p>` : ''}
${tabelaValores(orcamento)}

        <h3 style="color: ${VERDE}; border-bottom: 1px solid #e2e8f0; padding-bottom: 8px; margin-top: 24px;">Contato</h3>
        <p style="margin: 8px 0;"><strong>📞 WhatsApp:</strong> ${escaparHtml(telefone)}</p>
        <p style="margin: 8px 0;"><strong>✉️ E-mail:</strong> ${escaparHtml(email)}</p>
        ${idiomaHospede ? `<p style="margin: 8px 0;"><strong>🌐 Idioma:</strong> usou o site em ${idiomaHospede}</p>` : ''}

        <h3 style="color: ${VERDE}; border-bottom: 1px solid #e2e8f0; padding-bottom: 8px; margin-top: 24px;">Observações</h3>
        <p style="background-color: #f8fafc; padding: 12px; border-radius: 8px; font-style: italic; margin: 8px 0; border-left: 4px solid ${AREIA};">${obs}</p>

        <div style="text-align: center; margin: 32px 0 8px;">
          <a href="${escaparHtml(linkWhatsAppDoCliente)}" target="_blank" style="background-color: ${VERDE}; color: #ffffff; text-decoration: none; padding: 14px 28px; font-weight: bold; border-radius: 999px; display: inline-block;">
            💬 Chamar hóspede no WhatsApp
          </a>
          ${linkDecisao ? `<p style="margin: 20px 0 0;"><a href="${escaparHtml(linkDecisao)}" target="_blank" style="color: ${VERDE}; font-weight: bold;">Confirmar ou recusar o pedido</a></p>` : ''}
        </div>
      </div>

      <div style="text-align: center; font-size: 12px; color: #94a3b8; border-top: 1px solid #f1f5f9; padding: 16px 24px;">
        No Google Agenda o pedido aparece como "⏳ Solicitação".
        ${linkDecisao ? 'Não encaminhe este e-mail: o link acima permite decidir sobre o pedido.' : 'Ao confirmar, renomeie o evento; se recusar, apague-o para liberar as datas.'}
      </div>
    </div>
  `;
}
