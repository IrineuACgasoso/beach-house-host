// Configuração fixa para os testes: não muda quando os preços reais de shared/casa.js mudarem.
export const CASA_TESTE = {
  nome: 'Casa de Teste',
  capacidade: { maxHospedes: 10, maxBebes: 2 },
  horarios: { checkIn: '15:00', checkOut: '11:00' },
  minimoNoites: 2,
  precos: { diaria: 500, taxaLimpeza: 100, hospedesIncluidos: 4, valorHospedeExtra: 50 },
  sinal: { percentual: 50, horas: 24 },
  temporadas: [
    { nome: 'Réveillon', de: '12-30', ate: '01-01', diaria: 1500, minimoNoites: 3 },
    { nome: 'Carnaval', carnaval: true, diaria: 1200, minimoNoites: 4 },
    { nome: 'Feriado', de: '2027-04-02', ate: '2027-04-03', diaria: 900 },
    { nome: 'Alta', de: '12-15', ate: '02-28', diaria: 700 },
  ],
};

// Sem temporadas nem mínimo: os testes da API usam "amanhã" e não podem depender da data em que rodam.
export const CASA_SIMPLES = {
  ...CASA_TESTE,
  minimoNoites: 1,
  temporadas: [],
};
