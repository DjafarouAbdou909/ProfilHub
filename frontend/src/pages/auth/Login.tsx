import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router';

import { api } from '../../api';
import type { FieldErrors } from '../../types';
import { AuthField, firstError, focusFirstError, FormAlert, missingFields, SecureNote, SubmitButton } from './fields';
import { LockIcon, UserIcon } from './icons';

const REQUIRED = { username: "Saisissez votre nom d'utilisateur.", password: 'Saisissez votre mot de passe.' };

export default function Login() {
  const [params] = useSearchParams();
  const [values, setValues] = useState({ username: '', password: '' });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [alert, setAlert] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const onChange = (event: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = event.target;
    setValues((v) => ({ ...v, [name]: value }));
    if (value.trim()) setErrors(({ [name]: _, ...rest }) => rest);
    setAlert(null);
  };

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const missing = missingFields(values, REQUIRED);
    if (Object.keys(missing).length) {
      setErrors(missing);
      focusFirstError(missing);
      return;
    }
    setBusy(true);
    try {
      const { next } = await api.login({ ...values, next: params.get('next') ?? undefined });
      window.location.assign(next);
    } catch (err) {
      setAlert(err instanceof Error ? err.message : 'Connexion impossible.');
      setBusy(false);
    }
  };

  return (
    <>
      <h1>Content de vous revoir</h1>
      <p className="au-lede">Connectez-vous pour accéder à votre dashboard.</p>
      <form className="au-form" onSubmit={onSubmit} noValidate>
        <FormAlert message={alert} />
        <AuthField name="username" label="Nom d'utilisateur" icon={<UserIcon className="au-lead" />}
          autoComplete="username" autoCapitalize="none" spellCheck={false} placeholder="ex. amara.kone"
          value={values.username} onChange={onChange} error={firstError(errors, 'username')} />
        <AuthField name="password" type="password" label="Mot de passe" icon={<LockIcon className="au-lead" />}
          autoComplete="current-password" placeholder="Votre mot de passe"
          value={values.password} onChange={onChange} error={firstError(errors, 'password')}
          aside={<Link className="au-link" to="/auth/password-reset">Mot de passe oublié ?</Link>} />
        <SubmitButton busy={busy} label="Se connecter" busyLabel="Connexion…" />
        <SecureNote />
      </form>
    </>
  );
}
