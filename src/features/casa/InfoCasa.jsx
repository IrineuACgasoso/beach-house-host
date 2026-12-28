import CabecalhoSecao from '../../ui/CabecalhoSecao';
import Cartao from '../../ui/Cartao';
import Comodidades from './Comodidades';
import { useIdioma } from '../../i18n/IdiomaContext';
import { CASA } from '../../../shared/casa.js';

export default function InfoCasa() {
  const { t: { casa: t }, conteudo: { QUARTOS } } = useIdioma();
  const numeros = [
    { valor: String(CASA.capacidade.maxHospedes), rotulo: t.hospedes },
    { valor: String(QUARTOS.length), rotulo: t.quartos },
    { valor: String(QUARTOS.filter((q) => q.suite).length), rotulo: t.suites },
    { valor: '<100m', rotulo: t.daPraia },
  ];

  return (
    <section id="casa" className="flex flex-col gap-10">
      <CabecalhoSecao
        sobretitulo={t.sobretitulo}
        titulo={t.titulo}
        descricao={t.descricao}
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
