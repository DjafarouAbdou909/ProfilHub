import { useState, type InputHTMLAttributes, type ReactNode } from 'react';

import type { FieldErrors } from '../../types';
import { AlertIcon, ArrowIcon, EyeIcon, EyeOffIcon, ShieldIcon } from './icons';

export function firstError(errors: FieldErrors, name: string): string | undefined {
  return errors[name]?.map((e) => e.message).join(' ');
}

/** Focus the input of the first field with an error. */
export function focusFirstError(errors: FieldErrors) {
  const [first] = Object.keys(errors);
  if (first) document.getElementById(`id_${first}`)?.focus();
}

/** Required-field check run before submitting, mirroring the mockup. */
export function missingFields<T extends Record<string, string>>(values: T, messages: Partial<Record<keyof T, string>>) {
  const errors: FieldErrors = {};
  for (const [name, message] of Object.entries(messages)) {
    if (!values[name]?.trim()) errors[name] = [{ message: message as string, code: 'required' }];
  }
  return errors;
}

interface FieldProps extends InputHTMLAttributes<HTMLInputElement> {
  name: string;
  label: string;
  icon: ReactNode;
  error?: string;
  aside?: ReactNode;
}

export function AuthField({ name, label, icon, error, aside, type = 'text', ...input }: FieldProps) {
  const [visible, setVisible] = useState(false);
  const isPassword = type === 'password';
  const id = `id_${name}`;
  const errorId = `e-${name}`;

  return (
    <div className={`au-field${error ? ' is-error' : ''}`}>
      <div className="au-label-row">
        <label htmlFor={id}>{label}</label>
        {aside}
      </div>
      <div className={`au-control${isPassword ? ' has-toggle' : ''}`}>
        {icon}
        <input
          id={id}
          name={name}
          type={isPassword && visible ? 'text' : type}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          {...input}
        />
        {isPassword && (
          <button
            type="button"
            className="au-toggle"
            aria-pressed={visible}
            aria-label={visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
            onClick={() => setVisible(!visible)}
          >
            {visible ? <EyeOffIcon /> : <EyeIcon />}
          </button>
        )}
      </div>
      {error && (
        <p className="au-msg" id={errorId}>
          <AlertIcon />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}

export function FormAlert({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div className="au-alert" role="alert">
      <AlertIcon />
      <span>{message}</span>
    </div>
  );
}

export function SubmitButton({ busy, label, busyLabel }: { busy: boolean; label: string; busyLabel: string }) {
  return (
    <button type="submit" className="au-btn" aria-busy={busy}>
      {busy && <span className="au-spinner" aria-hidden="true" />}
      <span>{busy ? busyLabel : label}</span>
      {!busy && <ArrowIcon />}
    </button>
  );
}

export function SecureNote() {
  return (
    <p className="au-secure">
      <ShieldIcon />
      Connexion chiffrée et sécurisée
    </p>
  );
}
