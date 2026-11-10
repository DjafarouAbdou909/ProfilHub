import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Link } from 'react-router';

import { api, ApiError } from '../../api';
import { ErrorBox } from '../../components/ui';
import type { FieldErrors } from '../../types';
import { Field, FieldError, PasswordField } from './fields';

const EMPTY = { username: '', email: '', password1: '', password2: '' };

export default function Signup() {
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const onChange = (event: ChangeEvent<HTMLInputElement>) =>
    setValues((current) => ({ ...current, [event.target.name]: event.target.value }));

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setErrors({});
    setError(null);
    try {
      const { next } = await api.signup(values);
      window.location.assign(next);
    } catch (err) {
      if (err instanceof ApiError && Object.keys(err.fieldErrors).length) setErrors(err.fieldErrors);
      else setError(err instanceof Error ? err.message : 'Inscription impossible.');
      setBusy(false);
    }
  };

  return (
    <>
      <header className="auth-header">
        <h1>Créer un compte</h1>
        <p>Votre CV en ligne et votre QR code en deux minutes.</p>
      </header>
      {error && <ErrorBox message={error} />}
      <form className="auth-form" onSubmit={onSubmit} noValidate>
        <FieldError errors={errors} name="__all__" />
        <Field label="Nom d'utilisateur" name="username" autoComplete="username" required maxLength={150}
          value={values.username} onChange={onChange} errors={errors} />
        <Field label="Email" name="email" type="email" autoComplete="email" required
          value={values.email} onChange={onChange} errors={errors} />
        <PasswordField label="Mot de passe" name="password1" autoComplete="new-password" required
          value={values.password1} onChange={onChange} errors={errors} />
        <PasswordField label="Confirmer le mot de passe" name="password2" autoComplete="new-password" required
          value={values.password2} onChange={onChange} errors={errors} />
        <p className="hint">8 caractères minimum, pas uniquement des chiffres.</p>
        <button type="submit" className="btn btn-primary btn-lg" disabled={busy}>
          {busy ? 'Création…' : 'Créer mon compte'}
        </button>
      </form>
      <p className="auth-switch">Déjà un compte ? <Link to="/auth/login" className="link">Se connecter</Link></p>
    </>
  );
}
