import { useState } from 'react';

import { api } from '../api';
import { useApp, useMe } from '../context';
import { Icon } from './Icon';

export function VerifyBanner() {
  const me = useMe();
  const { notify } = useApp();
  const [sending, setSending] = useState(false);
  if (me.email_verified) return null;

  const resend = async () => {
    setSending(true);
    try {
      notify((await api.resendVerification()).detail);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Envoi impossible.', 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="banner">
      <Icon name="mail" />
      <p>
        Vérifiez votre adresse <strong>{me.email}</strong> pour recevoir les alertes de visite par email.
      </p>
      <button type="button" className="btn btn-sm btn-warning" onClick={resend} disabled={sending}>
        {sending ? 'Envoi…' : "Renvoyer l'email"}
      </button>
    </div>
  );
}
