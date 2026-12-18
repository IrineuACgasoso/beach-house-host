import { MapPin } from 'lucide-react';
import CardAcao from '../../utils/CardAcao';

// Lista de restaurantes — adicione novos locais aqui.
const restaurantes = [
  {
    nome: 'Restaurante Tua Casa Hamburgueria e Petiscaria Delivery',
    descricao: 'Hamburgueria incrível bem próxima do Beach House. Possuem um ótimo atendimento e aceitam delivery.',
    acao: 'MAPS_TUA_CASA',
  },
  {
    nome: 'Casa da Praia Lounge e Pizzaria',
    descricao: 'A melhor pizza de Maragogi. Somente há 10 minutos do condomínio. Localizada no centro de Barra Grande.',
    acao: 'MAPS_CASA_DA_PRAIA',
  },
  {
    nome: 'Rei das Coxinhas Peroba',
    descricao: 'Perfeito para lanchar ou tomar café da manhã. E o melhor: é só atravessar a rua do condomínio e você já chegou.',
    acao: 'MAPS_REI_DAS_COXINHAS',
  },
  {
    nome: 'Restaurante Manoa Beach Club',
    descricao: 'Outra incrível pizzaria da região de Barra Grande, ótima para passar a tarde à beira mar.',
    acao: 'MAPS_MANOA',
  },
];

export default function Gastronomia() {
  return (
    <div className="flex flex-col gap-5">
      <p className="text-[15px] leading-relaxed text-slate-600">
        Selecionamos os nossos restaurantes e lanchonetes favoritos nas redondezas da Casa 210. Clique nos locais
        abaixo para ver a rota no Google Maps:
      </p>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {restaurantes.map((rest) => (
          <CardAcao
            key={rest.acao}
            icone={<MapPin className="size-5" />}
            titulo={rest.nome}
            descricao={rest.descricao}
            acao={rest.acao}
          />
        ))}
      </div>
    </div>
  );
}
