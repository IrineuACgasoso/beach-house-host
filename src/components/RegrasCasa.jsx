import { VolumeX, Trash2, Zap, HeartHandshake } from 'lucide-react';
import { PetProibido } from '../utils/emojiCreator';
import CabecalhoSecao from './ui/CabecalhoSecao';

const regras = [
  {
    icone: VolumeX,
    titulo: 'Lei do Silêncio',
    texto: 'Pedimos a gentileza de respeitar as regras de convivência na questão do silêncio, garantindo a tranquilidade do condomínio e dos vizinhos.',
  },
  {
    icone: Zap,
    titulo: 'Uso Consciente',
    texto: 'Ajude-nos a preservar o meio ambiente! Lembre-se de desligar os ares-condicionados e as luzes sempre que sair da casa.',
  },
  {
    icone: PetProibido,
    titulo: 'Proibido Pets',
    texto: 'Adoramos todos os bichinhos, mas para manter o padrão de limpeza e garantir o conforto de todos os hóspedes e vizinhos, não acomodamos pets.',
  },
  {
    icone: Trash2,
    titulo: 'Coleta de Lixo',
    texto: 'Mantenha o ambiente limpo. Ao final da estadia, pedimos que todo o lixo seja recolhido e depositado nas lixeiras do condomínio, respeitando a divisão de recicláveis e não recicláveis.',
  },
  {
    icone: HeartHandshake,
    titulo: 'Cuidado com o Espaço',
    texto: 'A casa foi preparada com muito carinho para você. Cuide dos móveis, utensílios e da piscina como se fossem seus.',
  },
];

export default function RegrasCasa() {
  return (
    <section id="convivencia" className="flex flex-col gap-8">
      <CabecalhoSecao
        sobretitulo="Boa convivência"
        titulo="Combinados para uma estadia tranquila"
        descricao="Para que a sua experiência e a nossa relação sejam as melhores possíveis, listamos algumas orientações importantes para a sua estadia."
      />

      <ol className="grid gap-3 sm:grid-cols-2">
        {regras.map(({ icone: Icone, titulo, texto }, index) => (
          <li
            key={titulo}
            className={`relative flex flex-col gap-4 rounded-3xl bg-white p-6 shadow-suave ring-1 ring-verde-casa/5 ${
              index === regras.length - 1 ? 'sm:col-span-2 sm:flex-row sm:items-start' : ''
            }`}
          >
            <span className="absolute right-6 top-5 font-display text-sm font-medium text-areia-escura tabular-nums">
              {String(index + 1).padStart(2, '0')}
            </span>
            <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-verde-claro text-verde-casa">
              <Icone className="size-6" />
            </span>
            <div>
              <h3 className="mb-1.5 font-semibold text-verde-casa">{titulo}</h3>
              <p className="text-sm leading-relaxed text-slate-600">{texto}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
