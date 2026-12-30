// api/_lib/google.js
// Acesso ao Google Agenda pela service account. Arquivos em api/_lib não viram endpoints na Vercel.
import 'dotenv/config';
import { google } from 'googleapis';

/** ID da agenda. VITE_GOOGLE_CALENDAR_ID é aceito por compatibilidade com o .env antigo. */
export const idDaAgenda = () => process.env.GOOGLE_CALENDAR_ID || process.env.VITE_GOOGLE_CALENDAR_ID;

export const credenciaisGooglePresentes = () =>
  Boolean(process.env.CLOUD_RESERVE_MANAGER_MAIL && process.env.GOOGLE_PRIVATE_KEY && idDaAgenda());

const autenticar = (escopo) =>
  new google.auth.GoogleAuth({
    credentials: {
      client_email: process.env.CLOUD_RESERVE_MANAGER_MAIL,
      private_key: process.env.GOOGLE_PRIVATE_KEY.trim().replace(/\\n/g, '\n'),
    },
    scopes: [escopo],
  });

let clienteCache = null;

export function clienteAgenda() {
  if (clienteCache) return clienteCache;
  const auth = autenticar('https://www.googleapis.com/auth/calendar.events');
  clienteCache = google.calendar({ version: 'v3', auth });
  return clienteCache;
}

async function listar({ inicioIso, fimIso }, campos) {
  const calendar = clienteAgenda();
  const eventos = [];
  let pageToken;

  do {
    const { data } = await calendar.events.list({
      calendarId: idDaAgenda(),
      timeMin: `${inicioIso}T00:00:00-03:00`,
      timeMax: `${fimIso}T23:59:59-03:00`,
      singleEvents: true,
      maxResults: 2500,
      pageToken,
      fields: `nextPageToken,items(${campos})`,
    });
    eventos.push(...(data.items || []));
    pageToken = data.nextPageToken;
  } while (pageToken);

  return eventos;
}

const CAMPOS_DE_DATA = 'start,end,status,transparency';

/**
 * Lista os eventos que tocam o intervalo [inicioIso, fimIso].
 * Pede ao Google SOMENTE os campos de data/status: nomes e contatos dos hóspedes
 * nunca saem da agenda.
 */
export const listarEventos = (intervalo) => listar(intervalo, CAMPOS_DE_DATA);

/** Igual, mas COM os dados dos hóspedes. Só para o painel da casa, depois de conferir a sessão. */
export const listarAgenda = (intervalo) => listar(intervalo, `id,summary,description,extendedProperties,${CAMPOS_DE_DATA}`);

export async function inserirEvento(evento) {
  const { data } = await clienteAgenda().events.insert({
    calendarId: idDaAgenda(),
    requestBody: evento,
    fields: 'id',
  });
  return data;
}

export async function obterEvento(eventId) {
  const { data } = await clienteAgenda().events.get({
    calendarId: idDaAgenda(),
    eventId,
    fields: 'id,status,summary,description,start,end,extendedProperties',
  });
  return data;
}

/** Altera só os campos enviados (as propriedades privadas não citadas são mantidas). */
export async function atualizarEvento(eventId, campos) {
  await clienteAgenda().events.patch({ calendarId: idDaAgenda(), eventId, requestBody: campos, fields: 'id' });
}

export async function apagarEvento(eventId) {
  await clienteAgenda().events.delete({ calendarId: idDaAgenda(), eventId });
}

/** Lê intervalos de uma planilha (somente leitura). Devolve uma lista de linhas por intervalo. */
export async function lerPlanilha(spreadsheetId, ranges) {
  const auth = autenticar('https://www.googleapis.com/auth/spreadsheets.readonly');
  const { data } = await google.sheets({ version: 'v4', auth }).spreadsheets.values.batchGet({
    spreadsheetId,
    ranges,
    valueRenderOption: 'UNFORMATTED_VALUE', // preços como número
    dateTimeRenderOption: 'FORMATTED_STRING', // datas como aparecem na tela
  });
  return data.valueRanges.map(({ values }) => values ?? []);
}
