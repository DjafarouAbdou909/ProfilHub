import { useApp } from '../context';
import { Icon } from './Icon';

export function Toasts() {
  const { toasts, dismiss } = useApp();
  return (
    <div className="toasts" aria-live="polite">
      {toasts.map((toast) => (
        <div key={toast.id} className={`toast toast-${toast.level}`}>
          <Icon name={toast.level === 'error' ? 'alert' : 'check'} size={16} />
          <span>{toast.message}</span>
          <button type="button" aria-label="Fermer" onClick={() => dismiss(toast.id)}>
            <Icon name="close" size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}
