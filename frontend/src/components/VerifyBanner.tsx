import { useEffect, useState, type CSSProperties } from 'react';

import { api } from '../api';
import { useApp, useMe } from '../context';
import { DbIcon } from './layout/icons';

/** Email verification banner, shown until the address is confirmed. */
export function VerifyBanner({ style }: { style?: CSSProperties }) {
  const me = useMe();
  const { notify, refreshMe } = useApp();
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle');

  // The link is usually opened in another tab or on a phone: recheck when the user comes back.
  useEffect(() => {
    if (me.email_verified) return;
    const recheck = () => { if (document.visibilityState === 'visible') void refreshMe(); };
    document.addEventListener('visibilitychange', recheck);
    return () => document.removeEventListener('visibilitychange', recheck);
  }, [me.email_verified, refreshMe]);

  if (me.email_verified) return null;

  const resend = async () => {
    setState('sending');
    try {
      notify((await api.resendVerification()).detail);
      setState('sent');
      window.setTimeout(() => setState('idle'), 3200);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Envoi impossible.', 'error');
      setState('idle');
    }
  };

  return (
    <section className={`dh-verify dh-rise${state === 'sent' ? ' is-ok' : ''}`} style={style} aria-label="Vérification de l'adresse email">
      <span className="dh-verify-i"><DbIcon name="mail" /></span>
      <div className="dh-verify-tx">
        <b>Votre page n'est pas encore publiée</b>
        <p>Confirmez <em>{me.email}</em> pour rendre votre page visible, activer votre QR code et recevoir les alertes de visite.</p>
      </div>
      <button type="button" className={`dh-btn dh-btn-sm ${state === 'sent' ? 'is-done' : 'dh-btn-secondary'}`}
        onClick={resend} disabled={state === 'sending'}>
        {state === 'sending' && 'Envoi…'}
        {state === 'sent' && <><DbIcon name="check" />Email envoyé</>}
        {state === 'idle' && "Renvoyer l'email"}
      </button>
    </section>
  );
}
