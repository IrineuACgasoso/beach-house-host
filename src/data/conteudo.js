// src/data/conteudo.js
// ✏️ TEXTOS DA PÁGINA — edite aqui o que o hóspede lê (preços e regras de reserva ficam em shared/casa.js).
//
// 🙋 = precisa ser confirmado ou preenchido por você. O que está `null` ou vazio NÃO aparece no site:
// nunca preencha com dados inventados.
import { CASA } from '../../shared/casa.js';

// Camas descritas a partir das fotos. 🙋 Confirme os tamanhos (casal, queen, solteiro).
//   foto: chave de src/data/fotos.js
export const QUARTOS = [
  { nome: 'Suíte', foto: 'suite', suite: true, camas: ['1 cama de casal'] },
  { nome: 'Kitnet', foto: 'kitnet', suite: true, camas: ['1 cama de casal'], extra: 'Bancada com pia' }, // 🙋 é a 2ª suíte?
  { nome: 'Quarto 1', foto: 'quarto1', camas: ['2 camas'] },
  { nome: 'Quarto 2', foto: 'quarto2', camas: ['2 camas'] },
  { nome: 'Quarto 3', foto: 'quarto3', camas: ['1 cama de casal'] },
];

// Comodidades por grupo. `destaque: true` aparece direto na página; o resto, em "Mostrar todas".
// 🙋 Complete com o que a casa tem (geladeira, fogão, máquina de lavar, roupa de cama, vagas…).
export const COMODIDADES = [
  {
    grupo: 'Lazer e área externa',
    icone: 'lazer',
    itens: [
      { texto: 'Piscina privativa', destaque: true },
      { texto: 'Espaço gourmet com churrasqueira', destaque: true },
      { texto: 'Mesa para refeições ao ar livre' },
      { texto: 'Pia de apoio na área da churrasqueira' },
      { texto: 'Varanda' },
      { texto: 'Quintal gramado com jardim' },
    ],
  },
  {
    grupo: 'Conforto',
    icone: 'conforto',
    itens: [
      { texto: 'Ar-condicionado nos quartos e na sala', destaque: true },
      { texto: 'Cabideiros ou araras para roupas em alguns quartos' },
    ],
  },
  {
    grupo: 'Internet e entretenimento',
    icone: 'internet',
    itens: [
      { texto: 'Wi-Fi de alta velocidade, ideal para home office', destaque: true },
      { texto: 'Smart TV com aplicativos de streaming' },
    ],
  },
  {
    grupo: 'Segurança e acessibilidade',
    icone: 'seguranca',
    itens: [
      { texto: 'Condomínio fechado com segurança 24h', destaque: true },
      { texto: 'Casa térrea com acessibilidade para PCD', destaque: true },
    ],
  },
];

export const POLITICAS = {
  sinal: null, // 🙋 ex.: '50% na confirmação e o restante no check-in'
  cancelamento: null, // 🙋 ex.: 'Reembolso integral até 30 dias antes do check-in'
};

// Ponto propositalmente APROXIMADO (arredondado): mostra a região, não a casa.
export const LOCALIZACAO = {
  regiao: 'Maragogi, Alagoas',
  latitude: -8.94,
  longitude: -35.17,
  distancias: [
    { local: 'Praia', distancia: 'menos de 100 m' },
    { local: 'Lanchonete Rei das Coxinhas', distancia: 'em frente ao condomínio' },
    { local: 'Restaurantes de Barra Grande', distancia: 'cerca de 10 min' },
    // 🙋 Acrescente: mercado, farmácia, embarque para as Galés, aeroportos…
  ],
};

// 🙋 Preencha para exibir a seção "Seu anfitrião". `foto` é opcional (importe a imagem no topo do arquivo).
// Ex.: { nome: 'Nome', foto: null, bio: 'Texto curto', tempoResposta: 'em até 1 hora', idiomas: ['Português'] }
export const ANFITRIAO = null;

// 🙋 Só avaliações REAIS e com autorização. Vazio = a seção não aparece.
// Ex.: { autor: 'Nome', data: 'janeiro de 2026', origem: 'Airbnb', nota: 5, texto: '…' }
export const AVALIACOES = [];

// 🙋 Faltam respostas suas para: berço, roupa de cama e banho, estacionamento.
export const PERGUNTAS = [
  {
    pergunta: 'Como funciona a reserva?',
    resposta:
      'Escolha as datas e o número de hóspedes no calendário e envie a solicitação. Nada é cobrado pelo site: entramos em contato para combinar os detalhes e confirmar a reserva.',
  },
  {
    pergunta: 'Quantas pessoas a casa acomoda?',
    resposta: `Até ${CASA.capacidade.maxHospedes} hóspedes, entre adultos e crianças, em ${QUARTOS.length} quartos.`,
  },
  { pergunta: 'Posso levar meu pet?', resposta: 'Não. Para o conforto de todos os hóspedes e vizinhos, não acomodamos pets.' },
  {
    pergunta: 'O Wi-Fi serve para trabalhar?',
    resposta: 'Sim. A casa tem Wi-Fi de alta velocidade, adequado para home office.',
  },
  {
    pergunta: 'A casa é acessível?',
    resposta: 'A casa é térrea e tem acessibilidade para PCD. Se precisar de algo específico, fale com a gente antes de reservar.',
  },
  {
    pergunta: 'O mar é bom para crianças?',
    resposta: 'A praia tem águas mornas e tranquilas, sem ondas fortes. Crianças devem estar sempre acompanhadas por um adulto.',
  },
];
