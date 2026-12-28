import { useEffect, useRef, useState } from 'react';
import { useIdioma } from '../../i18n/IdiomaContext';
import { CHAVE_TURNSTILE, carregarTurnstile } from './turnstile';

/**
 * Widget do Turnstile. Cada token vale para UM envio: para gerar outro, monte de novo (mude a `key`).
 * `onToken` recebe o token, ou null quando ele expira.
 */
export default function VerificacaoHumana({ onToken }) {
  const { idioma, t } = useIdioma();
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
          language: idioma === 'pt' ? 'pt-br' : idioma,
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
  }, [onToken, idioma]);

  return (
    <div>
      <div ref={caixaRef} />
      {falhou && (
        <p className="text-xs font-medium text-red-600">
          {t.formulario.verificacaoFalhou}
        </p>
      )}
    </div>
  );
}
