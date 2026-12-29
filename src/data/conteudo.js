// ✏️ TEXTOS DA PÁGINA — edite aqui o que o hóspede lê (regras de reserva ficam em shared/casa.js).
//
// Cada texto tem três versões: { pt, en, es }. Mudou uma? Ajuste as outras duas.
// Um texto simples ('Kitnet') aparece igual nos três idiomas; se faltar uma tradução, sai em português.
//
// 🙋 = precisa ser confirmado ou preenchido por você. O que está `null` ou vazio NÃO aparece no site:
// nunca preencha com dados inventados.
import { CASA } from '../../shared/casa.js';

const CAMA_DE_CASAL = { pt: '1 cama de casal', en: '1 double bed', es: '1 cama matrimonial' };
const DUAS_CAMAS = { pt: '2 camas', en: '2 beds', es: '2 camas' };

// Camas descritas a partir das fotos. 🙋 Confirme os tamanhos (casal, queen, solteiro).
//   foto: chave de src/data/fotos.js
export const QUARTOS = [
  { nome: { pt: 'Suíte', en: 'En-suite bedroom', es: 'Suite' }, foto: 'suite', suite: true, camas: [CAMA_DE_CASAL] },
  {
    nome: { pt: 'Kitnet', en: 'Studio', es: 'Monoambiente' }, // 🙋 é a 2ª suíte?
    foto: 'kitnet',
    suite: true,
    camas: [CAMA_DE_CASAL],
    extra: { pt: 'Bancada com pia', en: 'Counter with sink', es: 'Mesada con pileta' },
  },
  { nome: { pt: 'Quarto 1', en: 'Bedroom 1', es: 'Habitación 1' }, foto: 'quarto1', camas: [DUAS_CAMAS] },
  { nome: { pt: 'Quarto 2', en: 'Bedroom 2', es: 'Habitación 2' }, foto: 'quarto2', camas: [DUAS_CAMAS] },
  { nome: { pt: 'Quarto 3', en: 'Bedroom 3', es: 'Habitación 3' }, foto: 'quarto3', camas: [CAMA_DE_CASAL] },
];

// Comodidades por grupo. `destaque: true` aparece direto na página; o resto, em "Mostrar todas".
// 🙋 Complete com o que a casa tem (geladeira, fogão, máquina de lavar, roupa de cama, vagas…).
export const COMODIDADES = [
  {
    grupo: { pt: 'Lazer e área externa', en: 'Leisure and outdoors', es: 'Ocio y exterior' },
    icone: 'lazer',
    itens: [
      { texto: { pt: 'Piscina privativa', en: 'Private pool', es: 'Piscina privada' }, destaque: true },
      { texto: { pt: 'Espaço gourmet com churrasqueira', en: 'Outdoor kitchen with barbecue', es: 'Quincho con parrilla' }, destaque: true },
      { texto: { pt: 'Mesa para refeições ao ar livre', en: 'Outdoor dining table', es: 'Mesa para comer al aire libre' } },
      { texto: { pt: 'Pia de apoio na área da churrasqueira', en: 'Sink next to the barbecue', es: 'Pileta junto a la parrilla' } },
      { texto: { pt: 'Varanda', en: 'Porch', es: 'Galería' } },
      { texto: { pt: 'Quintal gramado com jardim', en: 'Lawn and garden', es: 'Patio con césped y jardín' } },
    ],
  },
  {
    grupo: { pt: 'Conforto', en: 'Comfort', es: 'Confort' },
    icone: 'conforto',
    itens: [
      {
        texto: {
          pt: 'Ar-condicionado nos quartos e na sala',
          en: 'Air conditioning in the bedrooms and living room',
          es: 'Aire acondicionado en las habitaciones y la sala',
        },
        destaque: true,
      },
      {
        texto: {
          pt: 'Cabideiros ou araras para roupas em alguns quartos',
          en: 'Clothes racks in some bedrooms',
          es: 'Percheros en algunas habitaciones',
        },
      },
    ],
  },
  {
    grupo: { pt: 'Internet e entretenimento', en: 'Internet and entertainment', es: 'Internet y entretenimiento' },
    icone: 'internet',
    itens: [
      {
        texto: {
          pt: 'Wi-Fi de alta velocidade, ideal para home office',
          en: 'High-speed Wi-Fi, great for remote work',
          es: 'Wi-Fi de alta velocidad, ideal para trabajar',
        },
        destaque: true,
      },
      { texto: { pt: 'Smart TV com aplicativos de streaming', en: 'Smart TV with streaming apps', es: 'Smart TV con aplicaciones de streaming' } },
    ],
  },
  {
    grupo: { pt: 'Segurança e acessibilidade', en: 'Safety and accessibility', es: 'Seguridad y accesibilidad' },
    icone: 'seguranca',
    itens: [
      {
        texto: {
          pt: 'Condomínio fechado com segurança 24h',
          en: 'Gated community with 24-hour security',
          es: 'Barrio cerrado con seguridad 24 h',
        },
        destaque: true,
      },
      {
        texto: {
          pt: 'Casa térrea com acessibilidade para PCD',
          en: 'Single-storey house, accessible for people with disabilities',
          es: 'Casa de una planta, accesible para personas con discapacidad',
        },
        destaque: true,
      },
    ],
  },
];

export const POLITICAS = {
  // Percentual e prazo vêm de shared/casa.js, os mesmos usados no Pix.
  sinal: {
    pt: `Sinal de ${CASA.sinal.percentual}% para confirmar, pago em até ${CASA.sinal.horas} horas depois que aceitamos o pedido`,
    en: `${CASA.sinal.percentual}% deposit to confirm, paid within ${CASA.sinal.horas} hours after we accept your request`,
    es: `Seña del ${CASA.sinal.percentual}% para confirmar, pagada dentro de las ${CASA.sinal.horas} horas después de que aceptemos la solicitud`,
  },
  cancelamento: {
    pt: 'Devolvemos o sinal inteiro em cancelamentos até 7 dias antes do check-in. Depois disso, ele não é devolvido.',
    en: 'Full deposit refund if you cancel at least 7 days before check-in. After that, the deposit is non-refundable.',
    es: 'Devolvemos la seña completa si cancelas hasta 7 días antes del check-in. Después de ese plazo, no se devuelve.',
  },
};

// Ponto propositalmente APROXIMADO (arredondado): mostra a região, não a casa.
export const LOCALIZACAO = {
  regiao: { pt: 'Maragogi, Alagoas', en: 'Maragogi, Alagoas, Brazil', es: 'Maragogi, Alagoas, Brasil' },
  latitude: -8.94,
  longitude: -35.17,
  distancias: [
    { local: { pt: 'Praia', en: 'Beach', es: 'Playa' }, distancia: { pt: 'menos de 100 m', en: 'less than 100 m', es: 'menos de 100 m' } },
    {
      local: { pt: 'Lanchonete Rei das Coxinhas', en: 'Rei das Coxinhas snack bar', es: 'Cafetería Rei das Coxinhas' },
      distancia: { pt: 'em frente ao condomínio', en: 'across the street', es: 'enfrente del barrio' },
    },
    {
      local: { pt: 'Restaurantes de Barra Grande', en: 'Restaurants in Barra Grande', es: 'Restaurantes de Barra Grande' },
      distancia: { pt: 'cerca de 10 min', en: 'about 10 min', es: 'unos 10 min' },
    },
    // 🙋 Acrescente: mercado, farmácia, embarque para as Galés, aeroportos…
  ],
};

// 🙋 Preencha para exibir a seção "Seu anfitrião". `foto` é opcional (importe a imagem no topo do arquivo).
// Ex.: { nome: 'Nome', foto: null, bio: { pt, en, es }, tempoResposta: { pt: 'em até 1 hora', en: 'within 1 hour', es: 'en menos de 1 hora' }, idiomas: ['Português'] }
export const ANFITRIAO = null;

// 🙋 Só avaliações REAIS e com autorização. Vazio = a seção não aparece.
// O texto fica no idioma em que a pessoa escreveu.
// Ex.: { autor: 'Nome', data: { pt: 'janeiro de 2026', en: 'January 2026', es: 'enero de 2026' }, origem: 'Airbnb', nota: 5, texto: '…' }
export const AVALIACOES = [];

// 🙋 Faltam respostas suas para: berço, roupa de cama e banho, estacionamento.
export const PERGUNTAS = [
  {
    pergunta: { pt: 'Como funciona a reserva?', en: 'How does booking work?', es: '¿Cómo funciona la reserva?' },
    resposta: {
      pt: 'Escolha as datas e o número de hóspedes no calendário e envie a solicitação. Nada é cobrado ao enviar o pedido: entramos em contato para combinar os detalhes e confirmar a reserva.',
      en: 'Choose your dates and number of guests in the calendar and send the request. Nothing is charged when you send it: we contact you to arrange the details and confirm the booking.',
      es: 'Elige las fechas y el número de huéspedes en el calendario y envía la solicitud. No se cobra nada al enviarla: te contactamos para acordar los detalles y confirmar la reserva.',
    },
  },
  {
    pergunta: { pt: 'Quantas pessoas a casa acomoda?', en: 'How many people does the house sleep?', es: '¿Para cuántas personas es la casa?' },
    resposta: {
      pt: `Até ${CASA.capacidade.maxHospedes} hóspedes, entre adultos e crianças, em ${QUARTOS.length} quartos.`,
      en: `Up to ${CASA.capacidade.maxHospedes} guests, adults and children, in ${QUARTOS.length} bedrooms.`,
      es: `Hasta ${CASA.capacidade.maxHospedes} huéspedes, entre adultos y niños, en ${QUARTOS.length} habitaciones.`,
    },
  },
  {
    pergunta: { pt: 'Posso levar meu pet?', en: 'Can I bring my pet?', es: '¿Puedo llevar a mi mascota?' },
    resposta: {
      pt: 'Não. Para o conforto de todos os hóspedes e vizinhos, não acomodamos pets.',
      en: 'No. For the comfort of all guests and neighbours, we do not host pets.',
      es: 'No. Para la comodidad de todos los huéspedes y vecinos, no recibimos mascotas.',
    },
  },
  {
    pergunta: { pt: 'O Wi-Fi serve para trabalhar?', en: 'Is the Wi-Fi good enough for work?', es: '¿El Wi-Fi sirve para trabajar?' },
    resposta: {
      pt: 'Sim. A casa tem Wi-Fi de alta velocidade, adequado para home office.',
      en: 'Yes. The house has high-speed Wi-Fi, suitable for remote work.',
      es: 'Sí. La casa tiene Wi-Fi de alta velocidad, adecuado para el trabajo remoto.',
    },
  },
  {
    pergunta: { pt: 'A casa é acessível?', en: 'Is the house accessible?', es: '¿La casa es accesible?' },
    resposta: {
      pt: 'A casa é térrea e tem acessibilidade para PCD. Se precisar de algo específico, fale com a gente antes de reservar.',
      en: 'The house is on a single floor and accessible for people with disabilities. If you need something specific, talk to us before booking.',
      es: 'La casa es de una planta y accesible para personas con discapacidad. Si necesitas algo específico, escríbenos antes de reservar.',
    },
  },
  {
    pergunta: { pt: 'O mar é bom para crianças?', en: 'Is the sea good for children?', es: '¿El mar es bueno para niños?' },
    resposta: {
      pt: 'A praia tem águas mornas e tranquilas, sem ondas fortes. Crianças devem estar sempre acompanhadas por um adulto.',
      en: 'The beach has warm, calm water with no strong waves. Children must always be accompanied by an adult.',
      es: 'La playa tiene aguas cálidas y tranquilas, sin olas fuertes. Los niños deben estar siempre acompañados por un adulto.',
    },
  },
];
