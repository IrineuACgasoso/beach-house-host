import { Wifi, Home, Snowflake, MapPin, ShieldCheck, Waves, BedDouble, Tv, Accessibility, Check } from 'lucide-react';
import CabecalhoSecao from './ui/CabecalhoSecao';
import { CASA } from '../../shared/casa.js';

const numeros = [
  { valor: String(CASA.capacidade.maxHospedes), rotulo: 'Hóspedes' },
  { valor: '5', rotulo: 'Quartos' },
  { valor: '2', rotulo: 'Suítes' },
  { valor: '<100m', rotulo: 'Da praia' },
];

const comodidades = [
  { icone: Home, texto: `Acomoda até ${CASA.capacidade.maxHospedes} pessoas confortavelmente` },
  { icone: BedDouble, texto: '5 quartos (sendo 2 suítes)' },
  { icone: Waves, texto: 'Piscina privativa & Espaço Gourmet com Churrasqueira' },
  { icone: Snowflake, texto: 'Ambientes climatizados (Ar-condicionado nos quartos e sala)' },
  { icone: Tv, texto: 'Smart TV com acesso a aplicativos de streaming' },
  { icone: Wifi, texto: 'Conexão Wi-Fi de alta velocidade (Ideal para Home Office)' },
  { icone: ShieldCheck, texto: 'Localizada em condomínio fechado com segurança 24h' },
  { icone: Accessibility, texto: 'Casa térrea com acessibilidade para PCD' },
];

const regiao = [
  { titulo: 'Localização privilegiada', texto: 'Situada a menos de 100 metros das areias de Maragogi.' },
  { titulo: 'Mar calmo', texto: 'Praia de águas tranquilas, mornas e seguras, excelente para relaxar, nadar e aproveitar com crianças sem preocupações com ondas fortes.' },
  { titulo: 'Praticidade ao redor', texto: 'Ampla conveniência a poucos minutos, com mercados, padarias e excelentes restaurantes.' },
  { titulo: 'Tranquilidade garantida', texto: 'Condomínio estritamente residencial, seguro e monitorado para o seu total sossego.' },
];

export default function InfoCasa() {
  return (
    <section id="casa" className="flex flex-col gap-10">
      <CabecalhoSecao
        sobretitulo="Sobre a casa"
        titulo="Feita para dias leves à beira-mar"
        descricao="Aproveite dias inesquecíveis em nossa casa de praia personalizada. Um ambiente amplo, perfeito para descansar com a família, curtir uma piscina e relaxar ao som do mar. Localizada em uma região tranquila e de fácil acesso."
      />

      {/* Números em destaque */}
      <dl className="grid grid-cols-2 overflow-hidden rounded-3xl bg-white shadow-suave ring-1 ring-verde-casa/5 sm:grid-cols-4">
        {numeros.map((item, index) => (
          <div
            key={item.rotulo}
            className={`flex flex-col gap-1 p-5 sm:p-6 ${index > 0 ? 'sm:border-l' : ''} ${
              index % 2 === 1 ? 'border-l sm:border-l' : ''
            } ${index > 1 ? 'border-t sm:border-t-0' : ''} border-verde-claro`}
          >
            <dd className="font-display text-3xl font-medium text-verde-casa">{item.valor}</dd>
            <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500">{item.rotulo}</dt>
          </div>
        ))}
      </dl>

      {/* Comodidades */}
      <div>
        <h3 className="mb-5 font-display text-xl font-medium text-verde-casa">O que o espaço oferece</h3>
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {comodidades.map(({ icone: Icone, texto }) => (
            <li
              key={texto}
              className="group flex items-center gap-4 rounded-2xl bg-white/70 p-3.5 ring-1 ring-verde-casa/5 transition-all hover:bg-white hover:shadow-suave"
            >
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-onda-clara text-onda-casa transition-colors group-hover:bg-onda-casa group-hover:text-white">
                <Icone className="size-5" />
              </span>
              <span className="text-sm font-medium leading-snug text-slate-700">{texto}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* A região — bloco escuro para dar ritmo à página */}
      <div className="relative overflow-hidden rounded-[2rem] bg-verde-casa p-7 text-white sm:p-10">
        <div className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full bg-onda-casa/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -left-16 size-72 rounded-full bg-areia-casa/15 blur-3xl" />

        <div className="relative">
          <div className="mb-6 flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-full bg-areia-casa/15 ring-1 ring-areia-casa/30">
              <MapPin className="size-5 text-areia-casa" />
            </span>
            <h3 className="font-display text-2xl font-medium">A região</h3>
          </div>

          <ul className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
            {regiao.map((item) => (
              <li key={item.titulo} className="flex gap-3">
                <Check className="mt-0.5 size-5 shrink-0 text-areia-casa" />
                <div>
                  <p className="font-semibold text-white">{item.titulo}</p>
                  <p className="mt-1 text-sm leading-relaxed text-white/70">{item.texto}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
