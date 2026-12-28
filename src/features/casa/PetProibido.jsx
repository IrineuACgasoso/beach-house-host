import { Dog, Ban } from 'lucide-react';

// Ícone de "proibido pets": um cão sobreposto pelo símbolo de proibido.
// Usa currentColor, então herda a cor do elemento pai.
export const PetProibido = ({ className = '' }) => {
  return (
    <span className={`relative inline-grid place-items-center ${className}`}>
      <Dog className="size-[60%]" />
      <Ban className="absolute inset-0 size-full" />
    </span>
  );
};
