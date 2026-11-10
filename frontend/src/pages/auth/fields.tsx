import { useState, type InputHTMLAttributes } from 'react';

import { Icon } from '../../components/Icon';
import type { FieldErrors } from '../../types';

export function FieldError({ errors, name }: { errors: FieldErrors; name: string }) {
  const list = errors[name];
  return list?.length ? <p className="field-error">{list.map((e) => e.message).join(' ')}</p> : null;
}

interface FieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  name: string;
  errors?: FieldErrors;
}

export function Field({ label, name, errors = {}, ...input }: FieldProps) {
  return (
    <label className="field">
      <span>{label}</span>
      <input name={name} aria-invalid={Boolean(errors[name])} {...input} />
      <FieldError errors={errors} name={name} />
    </label>
  );
}

export function PasswordField({ label, name, errors = {}, ...input }: FieldProps) {
  const [visible, setVisible] = useState(false);
  return (
    <label className="field">
      <span>{label}</span>
      <span className="password-input">
        <input name={name} type={visible ? 'text' : 'password'} aria-invalid={Boolean(errors[name])} {...input} />
        <button type="button" className="password-toggle" onClick={() => setVisible(!visible)}
          aria-label={visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}>
          <Icon name={visible ? 'eyeOff' : 'eye'} size={16} />
        </button>
      </span>
      <FieldError errors={errors} name={name} />
    </label>
  );
}
