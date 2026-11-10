import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router';

import { api, ApiError } from '../../api';
import { Spinner } from '../../components/ui';
import type { FieldErrors } from '../../types';
import { AuthField, firstError, FormAlert, missingFields, SubmitButton } from './fields';
import { AlertIcon, LockIcon } from './icons';

const REQUIRED = { new_password1: 'Choisissez un mot de passe.', new_password2: 'Confirmez votre mot de passe.' };

export default function ResetPassword() {
  const { uid = '', token = '' } = useParams();
  const navigate = useNavigate();
  const [valid, setValid] = useState<boolean | null>(null);
  const [values, setValues] = useState({ new_password1: '', new_password2: '' });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [alert, setAlert] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.validateResetLink(uid, token).then((r) => setValid(r.valid)).catch(() => setValid(false));
  }, [uid, token]);

  const onChange = (event: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = event.target;
    setValues((v) => ({ ...v, [name]: value }));
    setErrors(({ [name]: _, ...rest }) => rest);
  };

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const missing = missingFields(values, REQUIRED);
    if (Object.keys(missing).length) return setErrors(missing);
    setBusy(true);
    setAlert(null);
    try {
      await api.confirmPasswordReset({ uid, token, ...values });
      navigate('/auth/password-reset-complete', { replace: true });
    } catch (err) {
      if (err instanceof ApiError && Object.keys(err.fieldErrors).length) setErrors(err.fieldErrors);
      else setAlert(err instanceof Error ? err.message : 'Réinitialisation impossible.');
      setBusy(false);
    }
  };

  if (valid === null) return <Spinner />;
  if (!valid) {
    return (
      <>
        <span className="au-result-icon is-error"><AlertIcon /></span>
        <h1>Lien expiré</h1>
        <p className="au-lede">Ce lien de réinitialisation est invalide ou a déjà été utilisé.</p>
        <Link to="/auth/password-reset" className="au-btn">Demander un nouveau lien</Link>
      </>
    );
  }

  return (
    <>
      <h1>Nouveau mot de passe</h1>
      <p className="au-lede">Choisissez un mot de passe que vous n'utilisez nulle part ailleurs.</p>
      <form className="au-form" onSubmit={onSubmit} noValidate>
        <FormAlert message={alert} />
        <AuthField name="new_password1" type="password" label="Nouveau mot de passe" icon={<LockIcon className="au-lead" />}
          autoComplete="new-password" placeholder="8 caractères minimum" autoFocus
          value={values.new_password1} onChange={onChange} error={firstError(errors, 'new_password1')} />
        <AuthField name="new_password2" type="password" label="Confirmer" icon={<LockIcon className="au-lead" />}
          autoComplete="new-password" placeholder="Retapez le mot de passe"
          value={values.new_password2} onChange={onChange} error={firstError(errors, 'new_password2')} />
        <SubmitButton busy={busy} label="Changer le mot de passe" busyLabel="Enregistrement…" />
      </form>
    </>
  );
}
