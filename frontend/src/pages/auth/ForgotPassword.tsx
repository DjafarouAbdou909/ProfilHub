import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';

import { api, ApiError } from '../../api';
import { Icon } from '../../components/Icon';
import type { FieldErrors } from '../../types';
import { Field } from './fields';

export default function ForgotPassword({ sent: initiallySent = false }: { sent?: boolean }) {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(initiallySent);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [busy, setBusy] = useState(false);

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setErrors({});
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
      <div className="auth-result">
        <span className="result-icon"><Icon name="mail" size={22} /></span>
        <h1>Vérifiez vos emails</h1>
        <p>Si un compte existe avec cette adresse, vous allez recevoir un lien de réinitialisation. Pensez à vérifier vos spams.</p>
        <Link to="/auth/login" className="btn btn-ghost">Retour à la connexion</Link>
      </div>
    );
  }

  return (
    <>
      <header className="auth-header">
        <h1>Mot de passe oublié</h1>
        <p>Entrez votre email pour recevoir un lien de réinitialisation.</p>
      </header>
      <form className="auth-form" onSubmit={onSubmit} noValidate>
        <Field label="Email" name="email" type="email" autoComplete="email" autoFocus required
          value={email} onChange={(e) => setEmail(e.target.value)} errors={errors} />
        <button type="submit" className="btn btn-primary btn-lg" disabled={busy || !email}>
          {busy ? 'Envoi…' : 'Envoyer le lien'}
        </button>
      </form>
      <p className="auth-switch"><Link to="/auth/login" className="link">Retour à la connexion</Link></p>
    </>
  );
}
