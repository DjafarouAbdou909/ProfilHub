import { useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router';

import { api } from '../../api';
import { ErrorBox } from '../../components/ui';
import { Field, PasswordField } from './fields';

export default function Login() {
  const [params] = useSearchParams();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const { next } = await api.login({ username, password, next: params.get('next') ?? undefined });
      window.location.assign(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Connexion impossible.');
      setBusy(false);
    }
  };

  return (
    <>
      <header className="auth-header">
        <h1>Bon retour</h1>
        <p>Connectez-vous pour accéder à votre espace.</p>
      </header>
      {error && <ErrorBox message={error} />}
      <form className="auth-form" onSubmit={onSubmit}>
        <Field label="Nom d'utilisateur" name="username" autoComplete="username" autoFocus required
          value={username} onChange={(e) => setUsername(e.target.value)} />
        <PasswordField label="Mot de passe" name="password" autoComplete="current-password" required
          value={password} onChange={(e) => setPassword(e.target.value)} />
        <Link to="/auth/password-reset" className="link auth-forgot">Mot de passe oublié ?</Link>
        <button type="submit" className="btn btn-primary btn-lg" disabled={busy}>
          {busy ? 'Connexion…' : 'Se connecter'}
        </button>
      </form>
      <p className="auth-switch">Pas encore de compte ? <Link to="/auth/inscription" className="link">Créer un compte</Link></p>
    </>
  );
}
