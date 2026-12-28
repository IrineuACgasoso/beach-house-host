import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Check, MapPin } from 'lucide-react';
import CabecalhoSecao from '../../ui/CabecalhoSecao';
import Cartao from '../../ui/Cartao';
import { useIdioma } from '../../i18n/IdiomaContext';
import { LOCALIZACAO } from '../../data/conteudo';

const { latitude, longitude } = LOCALIZACAO;

// Recorte do mapa em graus (~5 km de largura).
const LARGURA = 0.045;
const ALTURA = 0.025;
const URL_MAPA = `https://www.openstreetmap.org/export/embed.html?bbox=${[
  longitude - LARGURA / 2,
  latitude - ALTURA / 2,
  longitude + LARGURA / 2,
  latitude + ALTURA / 2,
].map((n) => n.toFixed(4)).join('%2C')}&layer=mapnik`;
const URL_GOOGLE = `https://www.google.com/maps/@${latitude},${longitude},14z`;

const pontosFortes = [
  {
    titulo: { pt: 'Mar calmo', en: 'Calm sea', es: 'Mar calmo' },
    texto: {
      pt: 'Praia de águas tranquilas, mornas e seguras, excelente para relaxar, nadar e aproveitar com crianças sem preocupações com ondas fortes.',
      en: 'A beach with calm, warm and safe water, excellent for relaxing, swimming and enjoying with children without worrying about strong waves.',
      es: 'Playa de aguas tranquilas, cálidas y seguras, excelente para relajarse, nadar y disfrutar con niños sin preocuparse por olas fuertes.',
    },
  },
  {
    titulo: { pt: 'Praticidade ao redor', en: 'Everything nearby', es: 'Todo cerca' },
    texto: {
      pt: 'Ampla conveniência a poucos minutos, com mercados, padarias e excelentes restaurantes.',
      en: 'Supermarkets, bakeries and excellent restaurants just a few minutes away.',
      es: 'Mercados, panaderías y excelentes restaurantes a pocos minutos.',
    },
  },
  {
    titulo: { pt: 'Tranquilidade garantida', en: 'Peace and quiet', es: 'Tranquilidad garantizada' },
    texto: {
      pt: 'Condomínio estritamente residencial, seguro e monitorado para o seu total sossego.',
      en: 'A strictly residential gated community, safe and monitored for your peace of mind.',
      es: 'Barrio cerrado estrictamente residencial, seguro y monitoreado para tu total tranquilidad.',
    },
  },
];

export default function Localizacao() {
  const { t: { localizacao: t }, local, conteudo: { LOCALIZACAO: { regiao, distancias } } } = useIdioma();
  const caixaRef = useRef(null);
  const [mostrarMapa, setMostrarMapa] = useState(false);

  // O mapa só é baixado quando a seção está chegando na tela.
  useEffect(() => {
    const observador = new IntersectionObserver(
      ([entrada]) => {
        if (!entrada.isIntersecting) return;
        setMostrarMapa(true);
        observador.disconnect();
      },
      { rootMargin: '300px' }
    );
    observador.observe(caixaRef.current);
    return () => observador.disconnect();
  }, []);

  return (
    <section id="localizacao" className="flex flex-col gap-8">
      <CabecalhoSecao
        sobretitulo={t.sobretitulo}
        titulo={t.titulo}
        descricao={t.descricao(regiao)}
      />

      <Cartao className="overflow-hidden">
        <div ref={caixaRef} className="relative h-72 overflow-hidden bg-onda-clara sm:h-96">
          {mostrarMapa && (
            // Sem interação: assim o mapa não "prende" a rolagem e o círculo continua no lugar certo.
            // Os 80px extras no topo ficam cortados e escondem os botões de zoom (o centro sobe 40px).
            <iframe
              src={URL_MAPA}
              title={t.mapa}
              tabIndex={-1}
              className="pointer-events-none absolute inset-x-0 bottom-0 h-[calc(100%+5rem)] w-full border-0"
            />
          )}
          <span className="pointer-events-none absolute left-1/2 top-[calc(50%-2.5rem)] grid size-28 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-onda-casa/25 ring-2 ring-onda-casa/60">
            <MapPin className="size-7 text-verde-casa" />
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-verde-claro px-6 py-4 text-xs">
          <a
            href={URL_GOOGLE}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-verde-casa underline underline-offset-4"
          >
            {t.abrir} <ArrowUpRight className="size-4" />
          </a>
          <a
            href="https://www.openstreetmap.org/copyright"
            target="_blank"
            rel="noopener noreferrer"
            className="text-slate-500 hover:underline"
          >
            © OpenStreetMap
          </a>
        </div>

        <dl className="divide-y divide-verde-claro px-6 py-2">
          {distancias.map(({ local: lugar, distancia }) => (
            <div key={lugar} className="flex items-baseline justify-between gap-6 py-3 text-sm">
              <dt className="text-slate-600">{lugar}</dt>
              <dd className="text-right font-semibold text-verde-casa">{distancia}</dd>
            </div>
          ))}
        </dl>
      </Cartao>

      <ul className="grid gap-x-8 gap-y-5 rounded-[2rem] bg-verde-casa p-7 text-white sm:grid-cols-2 sm:p-10">
        {pontosFortes.map((item) => (
          <li key={item.titulo.pt} className="flex gap-3">
            <Check className="mt-0.5 size-5 shrink-0 text-areia-casa" />
            <div>
              <p className="font-semibold">{local(item.titulo)}</p>
              <p className="mt-1 text-sm leading-relaxed text-white/70">{local(item.texto)}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
