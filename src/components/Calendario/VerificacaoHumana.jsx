import { useEffect, useRef, useState } from 'react';
import { CHAVE_TURNSTILE, carregarTurnstile } from '../../services/turnstile';

/**
 * Widget do Turnstile. Cada token vale para UM envio: para gerar outro, monte de novo (mude a `key`).
 * `onToken` recebe o token, ou null quando ele expira.
 */
export default function VerificacaoHumana({ onToken }) {
  const caixaRef = useRef(null);
  const [falhou, setFalhou] = useState(false);

  useEffect(() => {
    let id = null;
    let ativo = true;
    carregarTurnstile()
      .then((turnstile) => {
        if (!ativo) return;
        id = turnstile.render(caixaRef.current, {
          sitekey: CHAVE_TURNSTILE,
          language: 'pt-br',
          theme: 'light',
          size: 'flexible',
          callback: (token) => {
            setFalhou(false);
            onToken(token);
          },
          'expired-callback': () => onToken(null),
          'error-callback': () => {
            onToken(null);
            setFalhou(true);
          },
        });
      })
      .catch(() => ativo && setFalhou(true));
    return () => {
      ativo = false;
      if (id) window.turnstile.remove(id);
    };
  }, [onToken]);

  return (
    <div>
      <div ref={caixaRef} />
      {falhou && (
        <p className="text-xs font-medium text-red-600">
          A verificação de segurança não carregou. Desative o bloqueador de anúncios ou envie o pedido pelo WhatsApp.
        </p>
      )}
    </div>
  );
}
