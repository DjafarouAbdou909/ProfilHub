import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router';

import { api, ApiError } from '../../api';
import { Icon } from '../../components/Icon';
import { ErrorBox, Spinner } from '../../components/ui';
import type { FieldErrors } from '../../types';
import { FieldError, PasswordField } from './fields';

export default function ResetPassword() {
  const { uid = '', token = '' } = useParams();
  const navigate = useNavigate();
  const [valid, setValid] = useState<boolean | null>(null);
  const [passwords, setPasswords] = useState({ new_password1: '', new_password2: '' });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.validateResetLink(uid, token).then((r) => setValid(r.valid)).catch(() => setValid(false));
  }, [uid, token]);

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setErrors({});
    setError(null);
    try {
      await api.confirmPasswordReset({ uid, token, ...passwords });
      navigate('/auth/password-reset-complete', { replace: true });
    } catch (err) {
      if (err instanceof ApiError && Object.keys(err.fieldErrors).length) setErrors(err.fieldErrors);
      else setError(err instanceof Error ? err.message : 'Réinitialisation impossible.');
      setBusy(false);
    }
  };

  if (valid === null) return <Spinner />;
  if (!valid) {
    return (
      <div className="auth-result">
        <span className="result-icon result-icon-error"><Icon name="alert" size={22} /></span>
        <h1>Lien expiré</h1>
        <p>Ce lien de réinitialisation est invalide ou a déjà été utilisé.</p>
        <Link to="/auth/password-reset" className="btn btn-primary">Demander un nouveau lien</Link>
      </div>
    );
  }

  return (
    <>
      <header className="auth-header">
        <h1>Nouveau mot de passe</h1>
        <p>Choisissez un mot de passe que vous n'utilisez nulle part ailleurs.</p>
      </header>
      {error && <ErrorBox message={error} />}
      <form className="auth-form" onSubmit={onSubmit} noValidate>
        <FieldError errors={errors} name="__all__" />
        <PasswordField label="Nouveau mot de passe" name="new_password1" autoComplete="new-password" autoFocus required
          value={passwords.new_password1} errors={errors}
          onChange={(e) => setPasswords((p) => ({ ...p, new_password1: e.target.value }))} />
        <PasswordField label="Confirmer" name="new_password2" autoComplete="new-password" required
          value={passwords.new_password2} errors={errors}
          onChange={(e) => setPasswords((p) => ({ ...p, new_password2: e.target.value }))} />
        <button type="submit" className="btn btn-primary btn-lg" disabled={busy}>
          {busy ? 'Enregistrement…' : 'Changer le mot de passe'}
        </button>
      </form>
    </>
  );
}
