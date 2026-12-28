import { VolumeX, Trash2, Zap, HeartHandshake } from 'lucide-react';
import { PetProibido } from './PetProibido';
import CabecalhoSecao from '../../ui/CabecalhoSecao';
import { useIdioma } from '../../i18n/IdiomaContext';

const regras = [
  {
    icone: VolumeX,
    titulo: { pt: 'Lei do Silêncio', en: 'Quiet hours', es: 'Silencio' },
    texto: {
      pt: 'Pedimos a gentileza de respeitar as regras de convivência na questão do silêncio, garantindo a tranquilidade do condomínio e dos vizinhos.',
      en: 'Please respect the quiet rules, for the peace of the community and the neighbours.',
      es: 'Te pedimos respetar las reglas de silencio, para la tranquilidad del barrio y de los vecinos.',
    },
  },
  {
    icone: Zap,
    titulo: { pt: 'Uso Consciente', en: 'Mindful use', es: 'Uso responsable' },
    texto: {
      pt: 'Ajude-nos a preservar o meio ambiente! Lembre-se de desligar os ares-condicionados e as luzes sempre que sair da casa.',
      en: 'Help us protect the environment! Remember to turn off the air conditioning and the lights whenever you leave the house.',
      es: '¡Ayúdanos a cuidar el medio ambiente! Recuerda apagar el aire acondicionado y las luces siempre que salgas de la casa.',
    },
  },
  {
    icone: PetProibido,
    titulo: { pt: 'Proibido Pets', en: 'No pets', es: 'Sin mascotas' },
    texto: {
      pt: 'Adoramos todos os bichinhos, mas para manter o padrão de limpeza e garantir o conforto de todos os hóspedes e vizinhos, não acomodamos pets.',
      en: 'We love animals, but to keep the house clean and comfortable for all guests and neighbours, we do not host pets.',
      es: 'Nos encantan los animales, pero para mantener la limpieza y la comodidad de todos los huéspedes y vecinos, no recibimos mascotas.',
    },
  },
  {
    icone: Trash2,
    titulo: { pt: 'Coleta de Lixo', en: 'Rubbish', es: 'Basura' },
    texto: {
      pt: 'Mantenha o ambiente limpo. Ao final da estadia, pedimos que todo o lixo seja recolhido e depositado nas lixeiras do condomínio, respeitando a divisão de recicláveis e não recicláveis.',
      en: 'Keep the place clean. At the end of your stay, please take all rubbish to the community bins, separating recyclables from the rest.',
      es: 'Mantén limpio el lugar. Al final de la estadía, te pedimos llevar toda la basura a los contenedores del barrio, separando los reciclables del resto.',
    },
  },
  {
    icone: HeartHandshake,
    titulo: { pt: 'Cuidado com o Espaço', en: 'Care for the house', es: 'Cuidado de la casa' },
    texto: {
      pt: 'A casa foi preparada com muito carinho para você. Cuide dos móveis, utensílios e da piscina como se fossem seus.',
      en: 'The house was prepared for you with great care. Please treat the furniture, utensils and pool as if they were your own.',
      es: 'La casa fue preparada con mucho cariño para ti. Cuida los muebles, los utensilios y la piscina como si fueran tuyos.',
    },
  },
];

export default function RegrasCasa() {
  const { t: { convivencia: t }, local } = useIdioma();

  return (
    <section id="convivencia" className="flex flex-col gap-8">
      <CabecalhoSecao
        sobretitulo={t.sobretitulo}
        titulo={t.titulo}
        descricao={t.descricao}
      />

      <ol className="grid gap-3 sm:grid-cols-2">
        {regras.map(({ icone: Icone, titulo, texto }, index) => (
          <li
            key={titulo.pt}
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
              <h3 className="mb-1.5 font-semibold text-verde-casa">{local(titulo)}</h3>
              <p className="text-sm leading-relaxed text-slate-600">{local(texto)}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
