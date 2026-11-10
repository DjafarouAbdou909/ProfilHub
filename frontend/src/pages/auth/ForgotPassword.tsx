import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';

import { api, ApiError } from '../../api';
import type { FieldErrors } from '../../types';
import { AuthField, firstError, missingFields, SubmitButton } from './fields';
import { MailIcon } from './icons';

export default function ForgotPassword({ sent: initiallySent = false }: { sent?: boolean }) {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(initiallySent);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [busy, setBusy] = useState(false);

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const missing = missingFields({ email }, { email: 'Saisissez votre adresse email.' });
    if (Object.keys(missing).length) return setErrors(missing);
    setBusy(true);
    try {
      await api.requestPasswordReset(email);
      setSent(true);
    } catch (err) {
      if (err instanceof ApiError) setErrors(err.fieldErrors);
    } finally {
      setBusy(false);
    }
  };

  if (sent) {
    return (
      <>
        <span className="au-result-icon"><MailIcon /></span>
        <h1>Vérifiez vos emails</h1>
        <p className="au-lede">
          Si un compte existe avec cette adresse, vous allez recevoir un lien de réinitialisation.
          Pensez à vérifier vos spams.
        </p>
        <Link to="/auth/login" className="au-btn">Retour à la connexion</Link>
      </>
    );
  }

  return (
    <>
      <h1>Mot de passe oublié</h1>
      <p className="au-lede">Saisissez votre email pour recevoir un lien de réinitialisation.</p>
      <form className="au-form" onSubmit={onSubmit} noValidate>
        <AuthField name="email" type="email" label="Email" icon={<MailIcon className="au-lead" />}
          autoComplete="email" placeholder="vous@exemple.com" autoFocus
          value={email} onChange={(e) => { setEmail(e.target.value); setErrors({}); }}
          error={firstError(errors, 'email')} />
        <SubmitButton busy={busy} label="Envoyer le lien" busyLabel="Envoi…" />
      </form>
    </>
  );
}
