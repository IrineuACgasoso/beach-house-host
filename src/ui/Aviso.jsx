import { AlertCircle } from 'lucide-react';

const TIPOS = {
  atencao: 'bg-areia-bg text-areia-escura ring-areia-casa/30',
  erro: 'bg-red-50 text-red-700 ring-red-200',
};

export default function Aviso({ tipo = 'atencao', children }) {
  return (
    <div role="alert" className={`flex animate-fade-up items-start gap-3 rounded-2xl px-4 py-3 text-sm ring-1 ${TIPOS[tipo]}`}>
      <AlertCircle className="mt-0.5 size-4 shrink-0" />
      <p>{children}</p>
    </div>
  );
}
