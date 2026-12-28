import { Analytics } from '@vercel/analytics/react';
import Navbar from './components/Navbar';
import Header from './components/Header';
import Galeria from './components/Galeria';
import InfoCasa from './components/InfoCasa';
import Quartos from './components/Quartos';
import BomSaber from './components/BomSaber';
import Localizacao from './components/Localizacao';
import Avaliacoes from './components/Avaliacoes';
import Anfitriao from './components/Anfitriao';
import PerguntasFrequentes from './components/PerguntasFrequentes';
import RegrasCasa from './components/RegrasCasa';
import Guia from './components/Guia/Guia';
import Calendario from './components/Calendario/index';
import Footer from './components/Footer';
import BotaoWhatsApp from './components/BotaoWhatsApp';
import ToastProvider from './components/ui/ToastProvider';
import ReservaProvider from './components/Reserva/ReservaProvider';
import BarraReservaMobile from './components/Reserva/BarraReservaMobile';

function App() {
  return (
    <ToastProvider>
      <ReservaProvider>
        {/* pb no celular: espaço para a barra fixa de reserva não cobrir o rodapé */}
        <div className="min-h-screen pb-24 lg:pb-0">
          <Navbar />

          {/* Hero com a foto de Maragogi e a logo */}
          <Header />

          {/* Galeria de fotos */}
          <Galeria />

          {/* Conteúdo + calendário.
              Mobile: o calendário aparece logo após "Sobre a casa".
              Desktop: ele ocupa a coluna direita e fica fixo enquanto a página rola. */}
          <main className="mx-auto grid max-w-7xl grid-cols-1 items-start gap-x-14 gap-y-20 px-5 pb-24 sm:gap-y-28 sm:px-8 sm:pb-32 lg:grid-cols-12">
            <div className="lg:col-span-7 lg:col-start-1">
              <InfoCasa />
            </div>

            <aside
              id="reservar"
              className="lg:sticky lg:top-24 lg:col-span-5 lg:col-start-8 lg:row-span-2 lg:row-start-1"
            >
              <Calendario />
            </aside>

            {/* min-w-0: impede o carrossel de quartos de alargar a página no celular */}
            <div className="flex min-w-0 flex-col gap-20 sm:gap-28 lg:col-span-7 lg:col-start-1">
              <Quartos />
              <Avaliacoes />
              <Localizacao />
              <Guia />
              <BomSaber />
              <RegrasCasa />
              <Anfitriao />
              <PerguntasFrequentes />
            </div>
          </main>

          <Footer />

          <BotaoWhatsApp />

          <BarraReservaMobile />
        </div>
      </ReservaProvider>
      <Analytics />
    </ToastProvider>
  );
}

export default App;
