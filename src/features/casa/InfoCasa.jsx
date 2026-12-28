import CabecalhoSecao from '../../ui/CabecalhoSecao';
import Cartao from '../../ui/Cartao';
import Comodidades from './Comodidades';
import { QUARTOS } from '../../data/conteudo';
import { CASA } from '../../../shared/casa.js';

const numeros = [
  { valor: String(CASA.capacidade.maxHospedes), rotulo: 'Hóspedes' },
  { valor: String(QUARTOS.length), rotulo: 'Quartos' },
  { valor: String(QUARTOS.filter((q) => q.suite).length), rotulo: 'Suítes' },
  { valor: '<100m', rotulo: 'Da praia' },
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
      <Cartao as="dl" className="grid grid-cols-2 overflow-hidden sm:grid-cols-4">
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
      </Cartao>

      <Comodidades />
    </section>
  );
}
