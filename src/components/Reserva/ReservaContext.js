// src/components/Reserva/ReservaContext.js
// Estado da reserva compartilhado entre o widget, a barra fixa do celular e o botão do WhatsApp.
import { createContext, useContext } from 'react';

export const ReservaContext = createContext(null);

export function useReserva() {
  const contexto = useContext(ReservaContext);
  if (!contexto) throw new Error('useReserva precisa estar dentro de <ReservaProvider>.');
  return contexto;
}
