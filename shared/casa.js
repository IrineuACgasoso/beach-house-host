// shared/casa.js
// ⚙️ CONFIGURAÇÃO DA CASA — fonte única usada pelo site (widget de reserva) e pela API (validação).
// Mudou um preço ou uma regra? Edite AQUI e faça o deploy: site e servidor passam a usar o mesmo valor.
//
// Se GOOGLE_SHEETS_ID estiver definida, `minimoNoites`, `precos` e `temporadas` vêm da planilha e os daqui
// são ignorados (ver "Planilha de preços" em docs/PLANO.md).
//
// 🙋 Valores marcados com 🙋 são EXEMPLOS e precisam ser confirmados antes de publicar.

export const CASA = {
  nome: 'Casa 210',

  capacidade: {
    maxHospedes: 10, // adultos + crianças
    maxBebes: 2, // 🙋 bebês (até 2 anos) não contam na capacidade nem pagam
  },

  horarios: {
    checkIn: '15:00', // 🙋
    checkOut: '11:00', // 🙋
  },

  // Mínimo de noites fora das temporadas abaixo.
  minimoNoites: 2, // 🙋

  precos: {
    diaria: 800, // 🙋 diária padrão (baixa temporada), em reais
    taxaLimpeza: 250, // 🙋 cobrada uma vez por estadia (0 = sem taxa)
    hospedesIncluidos: 6, // 🙋 quantos hóspedes a diária já cobre
    valorHospedeExtra: 60, // 🙋 por hóspede acima do incluído, por noite (0 = sem cobrança)
  },

  // Temporadas com preço e mínimo de noites próprios.
  // A PRIMEIRA da lista que contém a noite vale — deixe as mais específicas em cima.
  //   de / ate : primeira e última NOITE (inclusive).
  //              'MM-DD'      → repete todo ano (pode virar o ano, ex.: '12-27' a '01-01')
  //              'AAAA-MM-DD' → só naquele período (ex.: um feriado prolongado específico)
  //   carnaval : true → as datas são calculadas sozinhas a cada ano (noites de sexta a terça de Carnaval)
  temporadas: [
    { nome: 'Réveillon', de: '12-27', ate: '01-01', diaria: 1800, minimoNoites: 5 }, // 🙋
    { nome: 'Carnaval', carnaval: true, diaria: 1500, minimoNoites: 4 }, // 🙋
    { nome: 'Alta temporada', de: '12-15', ate: '02-28', diaria: 1100, minimoNoites: 3 }, // 🙋
    { nome: 'Férias de julho', de: '07-01', ate: '07-31', diaria: 1000, minimoNoites: 3 }, // 🙋
  ],
};
