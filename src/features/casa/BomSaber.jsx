import { Clock, Users, Wallet, CalendarX } from 'lucide-react';
import CabecalhoSecao from '../../ui/CabecalhoSecao';
import Cartao from '../../ui/Cartao';
import { CASA } from '../../../shared/casa.js';
import { useIdioma } from '../../i18n/IdiomaContext';
import { useReserva } from '../reserva/ReservaContext';

export default function BomSaber() {
  const { t: { bomSaber: t }, comum, hora, conteudo: { POLITICAS } } = useIdioma();
  const { casa } = useReserva(); // o mínimo de noites pode vir da planilha
  const { horarios, capacidade } = CASA;

  const blocos = [
    {
      icone: Clock,
      titulo: t.horarios,
      linhas: [t.checkIn(hora(horarios.checkIn)), t.checkOut(hora(horarios.checkOut))],
    },
    {
      icone: Users,
      titulo: t.estadia,
      linhas: [
        t.capacidade(capacidade.maxHospedes),
        casa ? t.minimo(comum.noites(casa.minimoNoites)) : t.minimoVariavel,
      ],
    },
    { icone: Wallet, titulo: t.pagamento, linhas: [t.semCobranca, POLITICAS.sinal ?? t.sinalPadrao] },
    { icone: CalendarX, titulo: t.cancelamento, linhas: [POLITICAS.cancelamento ?? t.cancelamentoPadrao] },
  ];

  return (
    <section id="bom-saber" className="flex flex-col gap-8">
      <CabecalhoSecao sobretitulo={t.sobretitulo} titulo={t.titulo} />
      <Cartao as="dl" className="grid gap-x-8 gap-y-7 p-6 sm:grid-cols-2 sm:p-8">
        {blocos.map(({ icone: Icone, titulo, linhas }) => (
          <div key={titulo}>
            <dt className="mb-2 flex items-center gap-2.5 font-semibold text-verde-casa">
              <Icone className="size-5 text-onda-casa" /> {titulo}
            </dt>
            {linhas.map((linha) => (
              <dd key={linha} className="text-sm leading-relaxed text-slate-600">{linha}</dd>
            ))}
          </div>
        ))}
      </Cartao>
    </section>
  );
}
