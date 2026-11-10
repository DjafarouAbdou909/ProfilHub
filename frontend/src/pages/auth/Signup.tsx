import { useState, type ChangeEvent, type FormEvent } from 'react';

import { api, ApiError } from '../../api';
import type { FieldErrors } from '../../types';
import { AuthField, firstError, focusFirstError, FormAlert, missingFields, SecureNote, SubmitButton } from './fields';
import { LockIcon, MailIcon, UserIcon } from './icons';

const REQUIRED = {
  username: "Choisissez un nom d'utilisateur.",
  email: 'Saisissez votre adresse email.',
  password1: 'Choisissez un mot de passe.',
  password2: 'Confirmez votre mot de passe.',
};

export default function Signup() {
  const [values, setValues] = useState({ username: '', email: '', password1: '', password2: '' });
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
      const { next } = await api.signup(values);
      window.location.assign(next);
    } catch (err) {
      if (err instanceof ApiError && Object.keys(err.fieldErrors).length) {
        setErrors(err.fieldErrors);
        focusFirstError(err.fieldErrors);
        setAlert(firstError(err.fieldErrors, '__all__') ?? null);
      } else {
        setAlert(err instanceof Error ? err.message : 'Inscription impossible.');
      }
      setBusy(false);
    }
  };

  return (
    <>
      <h1>Créer votre compte</h1>
      <p className="au-lede">Votre CV en ligne et votre QR code en deux minutes.</p>
      <form className="au-form" onSubmit={onSubmit} noValidate>
        <FormAlert message={alert} />
        <AuthField name="username" label="Nom d'utilisateur" icon={<UserIcon className="au-lead" />}
          autoComplete="username" autoCapitalize="none" spellCheck={false} placeholder="ex. amara.kone" maxLength={150}
          value={values.username} onChange={onChange} error={firstError(errors, 'username')} />
        <AuthField name="email" type="email" label="Email" icon={<MailIcon className="au-lead" />}
          autoComplete="email" placeholder="vous@exemple.com"
          value={values.email} onChange={onChange} error={firstError(errors, 'email')} />
        <AuthField name="password1" type="password" label="Mot de passe" icon={<LockIcon className="au-lead" />}
          autoComplete="new-password" placeholder="8 caractères minimum"
          value={values.password1} onChange={onChange} error={firstError(errors, 'password1')} />
        <AuthField name="password2" type="password" label="Confirmer le mot de passe" icon={<LockIcon className="au-lead" />}
          autoComplete="new-password" placeholder="Retapez le mot de passe"
          value={values.password2} onChange={onChange} error={firstError(errors, 'password2')} />
        <SubmitButton busy={busy} label="Créer mon compte" busyLabel="Création…" />
        <SecureNote />
      </form>
    </>
  );
}
