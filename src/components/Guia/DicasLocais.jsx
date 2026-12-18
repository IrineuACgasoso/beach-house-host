import { Ship, Sunset, Footprints, Utensils, Waves } from 'lucide-react';
import CardAcao from '../../utils/CardAcao';

export default function DicasLocais({ onAbrirGastronomia }) {
  const dicas = [
    {
      icone: <Waves className="size-5" />,
      titulo: 'Tábua de Marés',
      descricao: 'Sempre confira a tábua oficial para não perder a maré baixa. Clique aqui para acessar.',
      acao: 'LINK_TABUA_MARES',
    },
    {
      icone: <Utensils className="size-5" />,
      titulo: 'Gastronomia',
      descricao: 'Desfrute de ótimos restaurantes muito próximos à casa. Clique aqui para saber mais.',
      onClick: onAbrirGastronomia,
    },
    {
      icone: <Ship className="size-5" />,
      titulo: 'Piscinas Naturais',
      descricao: 'Agende um passeio de catamarã para as famosas Galés de Maragogi.',
    },
    {
      icone: <Sunset className="size-5" />,
      titulo: 'Pôr do Sol',
      descricao: 'Não perca o fim de tarde na praia ou no próprio mar.',
    },
    {
      icone: <Footprints className="size-5" />,
      titulo: 'Caminhada nos Bancos de Areia',
      descricao:
        'Aventure-se pelos bancos de areia de Maragogi na maré baixa, lembrando-se sempre de conferir a tábua de marés antes.',
    },
  ];

  return (
    <div className="flex flex-col gap-5">
      <p className="text-[15px] leading-relaxed text-slate-600">
        Preparamos algumas sugestões para você aproveitar o melhor de Maragogi e tornar sua estadia inesquecível:
      </p>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {dicas.map((item) => (
          <CardAcao
            key={item.titulo}
            icone={item.icone}
            titulo={item.titulo}
            descricao={item.descricao}
            acao={item.acao}
            onClick={item.onClick}
          />
        ))}
      </div>
    </div>
  );
}
