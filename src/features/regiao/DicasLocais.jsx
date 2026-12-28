import { Ship, Sunset, Footprints, Utensils, Waves } from 'lucide-react';
import CardAcao from './CardAcao';
import { useIdioma } from '../../i18n/IdiomaContext';

export default function DicasLocais({ onAbrirGastronomia }) {
  const { t, local } = useIdioma();
  const dicas = [
    {
      icone: <Waves className="size-5" />,
      titulo: { pt: 'Tábua de Marés', en: 'Tide table', es: 'Tabla de mareas' },
      descricao: {
        pt: 'Sempre confira a tábua oficial para não perder a maré baixa. Clique aqui para acessar.',
        en: 'Always check the official table so you do not miss low tide. Click here to open it.',
        es: 'Consulta siempre la tabla oficial para no perderte la marea baja. Haz clic aquí para verla.',
      },
      acao: 'LINK_TABUA_MARES',
    },
    {
      icone: <Utensils className="size-5" />,
      titulo: { pt: 'Gastronomia', en: 'Food', es: 'Gastronomía' },
      descricao: {
        pt: 'Desfrute de ótimos restaurantes muito próximos à casa. Clique aqui para saber mais.',
        en: 'Enjoy great restaurants very close to the house. Click here to learn more.',
        es: 'Disfruta de excelentes restaurantes muy cerca de la casa. Haz clic aquí para saber más.',
      },
      onClick: onAbrirGastronomia,
    },
    {
      icone: <Ship className="size-5" />,
      titulo: { pt: 'Piscinas Naturais', en: 'Natural pools', es: 'Piscinas naturales' },
      descricao: {
        pt: 'Agende um passeio de catamarã para as famosas Galés de Maragogi.',
        en: 'Book a catamaran trip to the famous Galés of Maragogi.',
        es: 'Reserva un paseo en catamarán a las famosas Galés de Maragogi.',
      },
    },
    {
      icone: <Sunset className="size-5" />,
      titulo: { pt: 'Pôr do Sol', en: 'Sunset', es: 'Atardecer' },
      descricao: {
        pt: 'Não perca o fim de tarde na praia ou no próprio mar.',
        en: 'Do not miss the late afternoon on the beach or in the sea.',
        es: 'No te pierdas el final de la tarde en la playa o en el mar.',
      },
    },
    {
      icone: <Footprints className="size-5" />,
      titulo: { pt: 'Caminhada nos Bancos de Areia', en: 'Sandbank walk', es: 'Caminata por los bancos de arena' },
      descricao: {
        pt: 'Aventure-se pelos bancos de areia de Maragogi na maré baixa, lembrando-se sempre de conferir a tábua de marés antes.',
        en: 'Explore the sandbanks of Maragogi at low tide, and always check the tide table first.',
        es: 'Recorre los bancos de arena de Maragogi con marea baja, y consulta siempre antes la tabla de mareas.',
      },
    },
  ];

  return (
    <div className="flex flex-col gap-5">
      <p className="text-[15px] leading-relaxed text-slate-600">
        {t.guia.introDicas}
      </p>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {dicas.map((item) => (
          <CardAcao
            key={item.titulo.pt}
            icone={item.icone}
            titulo={local(item.titulo)}
            descricao={local(item.descricao)}
            acao={item.acao}
            onClick={item.onClick}
          />
        ))}
      </div>
    </div>
  );
}
