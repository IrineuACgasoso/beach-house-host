import { MapPin } from 'lucide-react';
import CardAcao from './CardAcao';
import { useIdioma } from '../../i18n/IdiomaContext';

// Lista de restaurantes — adicione novos locais aqui.
const restaurantes = [
  {
    nome: 'Restaurante Tua Casa Hamburgueria e Petiscaria Delivery',
    descricao: {
      pt: 'Hamburgueria incrível bem próxima do Beach House. Possuem um ótimo atendimento e aceitam delivery.',
      en: 'Amazing burger place very close to the Beach House. Great service, and they deliver.',
      es: 'Una hamburguesería increíble muy cerca de Beach House. Excelente atención y con delivery.',
    },
    acao: 'MAPS_TUA_CASA',
  },
  {
    nome: 'Casa da Praia Lounge e Pizzaria',
    descricao: {
      pt: 'A melhor pizza de Maragogi. Somente há 10 minutos do condomínio. Localizada no centro de Barra Grande.',
      en: 'The best pizza in Maragogi. Just 10 minutes away, in the centre of Barra Grande.',
      es: 'La mejor pizza de Maragogi. A solo 10 minutos del barrio, en el centro de Barra Grande.',
    },
    acao: 'MAPS_CASA_DA_PRAIA',
  },
  {
    nome: 'Rei das Coxinhas Peroba',
    descricao: {
      pt: 'Perfeito para lanchar ou tomar café da manhã. E o melhor: é só atravessar a rua do condomínio e você já chegou.',
      en: 'Perfect for a snack or breakfast. Best of all: just cross the street and you are there.',
      es: 'Perfecto para merendar o desayunar. Y lo mejor: solo hay que cruzar la calle.',
    },
    acao: 'MAPS_REI_DAS_COXINHAS',
  },
  {
    nome: 'Restaurante Manoa Beach Club',
    descricao: {
      pt: 'Outra incrível pizzaria da região de Barra Grande, ótima para passar a tarde à beira mar.',
      en: 'Another amazing pizza place in Barra Grande, great for an afternoon by the sea.',
      es: 'Otra pizzería increíble de Barra Grande, ideal para pasar la tarde junto al mar.',
    },
    acao: 'MAPS_MANOA',
  },
];

export default function Gastronomia() {
  const { t, local } = useIdioma();
  return (
    <div className="flex flex-col gap-5">
      <p className="text-[15px] leading-relaxed text-slate-600">
        {t.guia.introGastronomia}
      </p>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {restaurantes.map((rest) => (
          <CardAcao
            key={rest.acao}
            icone={<MapPin className="size-5" />}
            titulo={rest.nome}
            descricao={local(rest.descricao)}
            acao={rest.acao}
          />
        ))}
      </div>
    </div>
  );
}
