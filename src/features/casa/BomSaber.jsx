import { Clock, Users, Wallet, CalendarX } from 'lucide-react';
import CabecalhoSecao from '../../ui/CabecalhoSecao';
import Cartao from '../../ui/Cartao';
import { CASA } from '../../../shared/casa.js';
import { POLITICAS } from '../../data/conteudo';

const { horarios, capacidade, minimoNoites } = CASA;

// '15:00' → '15h' (mesmo formato do widget de reserva)
const hora = (horario) => horario.replace(/:00$/, 'h');

const blocos = [
  {
    icone: Clock,
    titulo: 'Chegada e saída',
    linhas: [`Check-in a partir das ${hora(horarios.checkIn)}`, `Check-out até as ${hora(horarios.checkOut)}`],
  },
  {
    icone: Users,
    titulo: 'Estadia',
    linhas: [
      `Até ${capacidade.maxHospedes} hóspedes`,
      `Mínimo de ${minimoNoites} ${minimoNoites === 1 ? 'noite' : 'noites'} (pode ser maior em feriados e na alta temporada)`,
    ],
  },
  {
    icone: Wallet,
    titulo: 'Pagamento',
    linhas: ['Nada é cobrado pelo site', POLITICAS.sinal ?? 'Sinal e forma de pagamento são combinados antes da confirmação'],
  },
  {
    icone: CalendarX,
    titulo: 'Cancelamento',
    linhas: [POLITICAS.cancelamento ?? 'Consulte as condições com a gente antes de confirmar a reserva'],
  },
];

export default function BomSaber() {
  return (
    <section id="bom-saber" className="flex flex-col gap-8">
      <CabecalhoSecao sobretitulo="Antes de reservar" titulo="Bom saber" />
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
