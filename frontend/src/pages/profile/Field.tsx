import { useState, type InputHTMLAttributes, type ReactNode } from 'react';

import { DbIcon } from '../../components/layout/icons';

export interface FieldMessage {
  tone: 'error' | 'warn' | 'help';
  text: string;
}

interface FieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value'> {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  icon?: ReactNode;
  valid?: boolean;
  message?: FieldMessage | null;
  maxLength?: number;
  optional?: boolean;
  /** Keep the label for assistive technology only (the row already names the field). */
  hideLabel?: boolean;
}

/** Labelled input with optional leading icon, length counter and validation state. */
export function Field({ id, label, value, onChange, icon, valid, message, maxLength, optional = true, hideLabel, ...input }: FieldProps) {
  const [focused, setFocused] = useState(false);
  const error = message?.tone === 'error';
  const near = maxLength ? value.length >= maxLength * 0.9 : false;
  const showCount = maxLength && (focused || near);
  const messageId = `${id}-msg`;

  return (
    <div className={`pe-field${error ? ' is-error' : ''}`}>
      <div className={`pe-label${hideLabel ? ' pe-sr' : ''}`}>
        <label htmlFor={id}>{label}{optional && <span className="pe-opt">Facultatif</span>}</label>
        {showCount && <span className={`pe-count${near ? ' is-near' : ''}`}>{value.length}/{maxLength}</span>}
      </div>
      <div className="pe-control">
        {icon && <span className="pe-lead">{icon}</span>}
        <input
          id={id}
          className="pe-input"
          style={icon ? undefined : { paddingLeft: 14 }}
          value={value}
          maxLength={maxLength}
          aria-invalid={error}
          aria-describedby={message ? messageId : undefined}
          onChange={(e) => onChange(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          {...input}
        />
        {valid && !error && <span className="pe-state is-valid" aria-hidden="true"><DbIcon name="check" /></span>}
      </div>
      {message && (
        <p id={messageId} className={`pe-help${message.tone === 'help' ? '' : ` is-${message.tone}`}`}>
          <DbIcon name={message.tone === 'help' ? 'info' : 'alert'} />
          {message.text}
        </p>
      )}
    </div>
  );
}
