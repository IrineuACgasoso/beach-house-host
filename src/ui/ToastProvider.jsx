import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';
import { useIdioma } from '../i18n/IdiomaContext';
import { ToastContext } from './ToastContext';

const DURACAO_MS = 6000;

// Um aviso por vez: o mais novo substitui o anterior.
export default function ToastProvider({ children }) {
  const { t } = useIdioma();
  const [toast, setToast] = useState(null);

  const avisar = useCallback((mensagem, tipo = 'sucesso') => setToast({ mensagem, tipo }), []);

  useEffect(() => {
    if (!toast) return;
    const relogio = setTimeout(() => setToast(null), DURACAO_MS);
    return () => clearTimeout(relogio);
  }, [toast]);

  const Icone = toast?.tipo === 'erro' ? AlertCircle : CheckCircle2;

  return (
    <ToastContext.Provider value={avisar}>
      {children}
      {/* A região existe sempre: leitores de tela só anunciam mudanças em regiões já presentes. */}
      <div role="status" className="pointer-events-none fixed inset-x-4 top-24 z-50 flex justify-center">
        {toast && (
          <div className="pointer-events-auto flex max-w-md animate-fade-up items-start gap-3 rounded-2xl bg-verde-escuro py-3 pl-4 pr-3 text-sm text-white shadow-elevada">
            <Icone className={`mt-0.5 size-4 shrink-0 ${toast.tipo === 'erro' ? 'text-red-300' : 'text-areia-casa'}`} />
            <p>{toast.mensagem}</p>
            <button type="button" onClick={() => setToast(null)} aria-label={t.fecharAviso} className="rounded-full p-0.5 text-white/70 hover:text-white">
              <X className="size-4" />
            </button>
          </div>
        )}
      </div>
    </ToastContext.Provider>
  );
}
