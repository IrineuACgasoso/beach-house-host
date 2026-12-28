import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Check, MapPin } from 'lucide-react';
import CabecalhoSecao from './ui/CabecalhoSecao';
import { LOCALIZACAO } from '../data/conteudo';

const { regiao, latitude, longitude, distancias } = LOCALIZACAO;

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
  { titulo: 'Mar calmo', texto: 'Praia de águas tranquilas, mornas e seguras, excelente para relaxar, nadar e aproveitar com crianças sem preocupações com ondas fortes.' },
  { titulo: 'Praticidade ao redor', texto: 'Ampla conveniência a poucos minutos, com mercados, padarias e excelentes restaurantes.' },
  { titulo: 'Tranquilidade garantida', texto: 'Condomínio estritamente residencial, seguro e monitorado para o seu total sossego.' },
];

export default function Localizacao() {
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
        sobretitulo="Localização"
        titulo="A região"
        descricao={`${regiao}. O mapa mostra a área aproximada da casa.`}
      />

      <div className="overflow-hidden rounded-3xl bg-white shadow-suave ring-1 ring-verde-casa/5">
        <div ref={caixaRef} className="relative h-72 overflow-hidden bg-onda-clara sm:h-96">
          {mostrarMapa && (
            // Sem interação: assim o mapa não "prende" a rolagem e o círculo continua no lugar certo.
            // Os 80px extras no topo ficam cortados e escondem os botões de zoom (o centro sobe 40px).
            <iframe
              src={URL_MAPA}
              title="Mapa da região da casa"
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
            Abrir no Google Maps <ArrowUpRight className="size-4" />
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
          {distancias.map(({ local, distancia }) => (
            <div key={local} className="flex items-baseline justify-between gap-6 py-3 text-sm">
              <dt className="text-slate-600">{local}</dt>
              <dd className="text-right font-semibold text-verde-casa">{distancia}</dd>
            </div>
          ))}
        </dl>
      </div>

      <ul className="grid gap-x-8 gap-y-5 rounded-[2rem] bg-verde-casa p-7 text-white sm:grid-cols-2 sm:p-10">
        {pontosFortes.map((item) => (
          <li key={item.titulo} className="flex gap-3">
            <Check className="mt-0.5 size-5 shrink-0 text-areia-casa" />
            <div>
              <p className="font-semibold">{item.titulo}</p>
              <p className="mt-1 text-sm leading-relaxed text-white/70">{item.texto}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
