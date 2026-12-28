import { createContext, useContext } from 'react';

export const ToastContext = createContext(() => {});

/** const avisar = useToast(); avisar('Texto', 'sucesso' | 'erro') */
export const useToast = () => useContext(ToastContext);
