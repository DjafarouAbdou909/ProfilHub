import { useState, type FormEvent } from 'react';

import { api } from '../api';
import { Icon } from '../components/Icon';
import { Card, PageHeader } from '../components/ui';
import { VerifyBanner } from '../components/VerifyBanner';
import { useMe } from '../context';

function DeleteAccount() {
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api.deleteAccount(password);
      window.location.assign('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Suppression impossible.');
      setBusy(false);
    }
  };

  if (!open) {
    return (
      <button type="button" className="btn btn-danger-ghost" onClick={() => setOpen(true)}>
        <Icon name="trash" size={16} /> Supprimer mon compte
      </button>
    );
  }
  return (
    <form className="danger-form" onSubmit={onSubmit}>
      <p>
        Votre profil, votre CV, votre photo, votre QR code, vos statistiques, vos visiteurs et vos notifications
        seront <strong>définitivement supprimés</strong>. Votre lien public et votre QR code cesseront de fonctionner.
      </p>
      <label className="field">
        <span>Confirmez avec votre mot de passe</span>
        <input type="password" autoComplete="current-password" value={password}
          onChange={(e) => setPassword(e.target.value)} required />
      </label>
      {error && <p className="field-error">{error}</p>}
      <div className="form-actions">
        <button type="button" className="btn btn-ghost" onClick={() => setOpen(false)}>Annuler</button>
        <button type="submit" className="btn btn-danger" disabled={busy || !password}>
          {busy ? 'Suppression…' : 'Supprimer définitivement'}
        </button>
      </div>
    </form>
  );
}

export default function AccountPage() {
  const me = useMe();
  return (
    <>
      <PageHeader title="Compte" subtitle="Vos informations de connexion et la gestion de vos données." />
      <VerifyBanner />
      <Card title="Informations">
        <dl className="details">
          <div><dt>Nom d'utilisateur</dt><dd>@{me.username}</dd></div>
          <div><dt>Email de connexion</dt><dd>{me.email} {me.email_verified && <span className="pill pill-green">Vérifié</span>}</dd></div>
          <div><dt>Membre depuis</dt><dd>{new Date(me.date_joined).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}</dd></div>
        </dl>
        <a className="link" href="/auth/password-reset/">Changer mon mot de passe</a>
      </Card>
      {!me.is_superuser && (
        <Card title="Zone de danger" className="card-danger">
          <DeleteAccount />
        </Card>
      )}
    </>
  );
}
