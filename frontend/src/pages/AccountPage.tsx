import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Link } from 'react-router';

import { api, ApiError } from '../api';
import { Icon } from '../components/Icon';
import { DbAvatar, DbIcon, type DbIconName } from '../components/layout/icons';
import { VerifyBanner } from '../components/VerifyBanner';
import { useApp, useMe } from '../context';
import type { FieldErrors } from '../types';
import './dashboard.css';
import './account.css';

const longDate = (iso: string) => new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
const errorOf = (errors: FieldErrors, name: string) => errors[name]?.map((e) => e.message).join(' ');

function Row({ icon, label, children, action }: { icon: DbIconName; label: string; children: ReactNode; action?: ReactNode }) {
  return (
    <div className="ac-row">
      <span className="ac-row-i"><DbIcon name={icon} /></span>
      <div className="ac-row-tx">
        <span className="ac-row-l">{label}</span>
        <div className="ac-row-v">{children}</div>
      </div>
      {action}
    </div>
  );
}

function PasswordInput({ name, label, value, onChange, error, autoComplete, hint }: {
  name: string; label: string; value: string; onChange: (v: string) => void;
  error?: string; autoComplete: string; hint?: string;
}) {
  const [visible, setVisible] = useState(false);
  const id = `ac-${name}`;
  return (
    <div className={`ac-field${error ? ' is-error' : ''}`}>
      <label htmlFor={id}>{label}</label>
      <div className="ac-control">
        <input id={id} name={name} type={visible ? 'text' : 'password'} value={value} autoComplete={autoComplete}
          onChange={(e) => onChange(e.target.value)} aria-invalid={Boolean(error)}
          aria-describedby={error || hint ? `${id}-msg` : undefined} />
        <button type="button" className="ac-toggle" onClick={() => setVisible((v) => !v)} aria-pressed={visible}
          aria-label={visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}>
          {visible ? 'Masquer' : 'Afficher'}
        </button>
      </div>
      {(error || hint) && <p id={`${id}-msg`} className={error ? 'ac-err' : 'ac-hint'}>{error ?? hint}</p>}
    </div>
  );
}

const EMPTY_PASSWORDS = { old_password: '', new_password1: '', new_password2: '' };

function PasswordCard() {
  const { notify } = useApp();
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState(EMPTY_PASSWORDS);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [alert, setAlert] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (name: keyof typeof EMPTY_PASSWORDS) => (value: string) => {
    setValues((v) => ({ ...v, [name]: value }));
    setErrors((e) => ({ ...e, [name]: [] }));
  };
  const close = () => {
    setOpen(false);
    setValues(EMPTY_PASSWORDS);
    setErrors({});
    setAlert(null);
  };

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const local: FieldErrors = {};
    if (!values.old_password) local.old_password = [{ message: 'Indiquez votre mot de passe actuel.', code: 'required' }];
    if (!values.new_password1) local.new_password1 = [{ message: 'Choisissez un nouveau mot de passe.', code: 'required' }];
    else if (values.new_password1 !== values.new_password2) {
      local.new_password2 = [{ message: 'Les deux mots de passe ne correspondent pas.', code: 'mismatch' }];
    }
    setAlert(null);
    if (Object.keys(local).length) {
      setErrors(local);
      return;
    }
    setBusy(true);
    try {
      await api.changePassword(values);
      notify('Mot de passe modifié. Un email de confirmation vous a été envoyé.');
      close();
    } catch (err) {
      if (err instanceof ApiError && Object.keys(err.fieldErrors).length) setErrors(err.fieldErrors);
      else setAlert(err instanceof Error ? err.message : 'Modification impossible.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="dh-card ac-card" aria-labelledby="ac-t-sec">
      <div className="dh-card-h"><h2 id="ac-t-sec">Sécurité</h2></div>
      <Row icon="lock" label="Mot de passe" action={!open && (
        <button type="button" className="dh-btn dh-btn-secondary dh-btn-sm" onClick={() => setOpen(true)}>Modifier</button>
      )}>
        <span className="ac-dots" aria-label="Masqué">••••••••••</span>
      </Row>
      {open && (
        <form className="ac-form" onSubmit={onSubmit} noValidate>
          <PasswordInput name="old_password" label="Mot de passe actuel" value={values.old_password}
            onChange={set('old_password')} error={errorOf(errors, 'old_password')} autoComplete="current-password" />
          <PasswordInput name="new_password1" label="Nouveau mot de passe" value={values.new_password1}
            onChange={set('new_password1')} error={errorOf(errors, 'new_password1')} autoComplete="new-password"
            hint="8 caractères minimum, pas uniquement des chiffres ni un mot de passe courant." />
          <PasswordInput name="new_password2" label="Confirmez le nouveau mot de passe" value={values.new_password2}
            onChange={set('new_password2')} error={errorOf(errors, 'new_password2')} autoComplete="new-password" />
          {alert && <p className="ac-alert" role="alert">{alert}</p>}
          <div className="ac-form-f">
            <a className="ac-link" href="/auth/password-reset/">Mot de passe oublié ?</a>
            <button type="button" className="dh-btn dh-btn-secondary" onClick={close}>Annuler</button>
            <button type="submit" className="dh-btn dh-btn-primary" disabled={busy}>{busy ? 'Enregistrement…' : 'Enregistrer'}</button>
          </div>
        </form>
      )}
      <Row icon="shield" label="Connexion">
        <span>Vos tentatives de connexion sont limitées pour protéger votre compte.</span>
      </Row>
    </section>
  );
}

const STOPPED = ['Page publique hors ligne', 'QR code inactif', 'Connexion impossible', 'Plus d’alertes'];
const KEPT = ['Profil', 'Photo et CV', 'Statistiques', 'Visiteurs'];

function DangerZone() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    const onClose = () => {
      setPassword('');
      setError(null);
    };
    el.addEventListener('close', onClose);
    return () => el.removeEventListener('close', onClose);
  }, []);

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api.deactivateAccount(password);
      window.location.assign('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Désactivation impossible.');
      setBusy(false);
    }
  };

  return (
    <section className="dh-card ac-danger" aria-labelledby="ac-t-danger">
      <div className="ac-danger-tx">
        <h2 id="ac-t-danger">Désactiver mon compte</h2>
        <p>Votre page publique et vos QR codes imprimés cesseront de fonctionner. Vos données sont conservées.</p>
      </div>
      <button type="button" className="ac-btn-danger" onClick={() => dialog.current?.showModal()}>
        Désactiver mon compte
      </button>

      <dialog ref={dialog} className="ac-dialog" aria-labelledby="ac-del-t"
        onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
        <form onSubmit={onSubmit}>
          <span className="ac-dialog-i"><Icon name="alert" size={22} /></span>
          <h3 id="ac-del-t">Désactiver votre compte ?</h3>
          <p>Vous serez déconnecté et ne pourrez plus vous connecter.</p>
          <ul className="ac-chips">{STOPPED.map((item) => <li key={item}>{item}</li>)}</ul>
          <p className="ac-kept-l">Conservé :</p>
          <ul className="ac-chips is-kept">{KEPT.map((item) => <li key={item}>{item}</li>)}</ul>
          <p className="ac-note">Pour réactiver votre compte plus tard, contactez l’équipe ProfilHub.</p>
          <PasswordInput name="delete_password" label="Confirmez avec votre mot de passe" value={password}
            onChange={(v) => { setPassword(v); setError(null); }} error={error ?? undefined} autoComplete="current-password" />
          <div className="ac-dialog-f">
            <button type="button" className="dh-btn dh-btn-secondary" onClick={() => dialog.current?.close()}>Annuler</button>
            <button type="submit" className="ac-btn-danger is-solid" disabled={busy || !password}>
              {busy ? 'Désactivation…' : 'Désactiver mon compte'}
            </button>
          </div>
        </form>
      </dialog>
    </section>
  );
}

export default function AccountPage() {
  const me = useMe();
  const { notify } = useApp();
  const publicUrl = me.profile_url.replace(/^https?:\/\//, '');
  const copyUrl = async () => {
    try {
      await navigator.clipboard.writeText(me.profile_url);
      notify('Lien copié dans le presse-papiers');
    } catch {
      window.prompt('Copiez le lien :', me.profile_url);
    }
  };

  return (
    <div className="dh ac">
      <div className="dh-head dh-rise">
        <div>
          <span className="dh-eyebrow">Paramètres</span>
          <h1>Mon compte</h1>
          <p>Vos informations de connexion, votre sécurité et vos données.</p>
        </div>
      </div>

      <VerifyBanner />

      <section className="dh-card ac-hero dh-rise" aria-label="Résumé du compte">
        <DbAvatar photoUrl={me.profile.photo_url} initials={me.profile.initials} size={68} />
        <div className="ac-hero-tx">
          <h2>{me.profile.display_name}</h2>
          <p>@{me.username}</p>
          <div className="ac-tags">
            {me.email_verified
              ? <span className="ac-tag is-ok"><DbIcon name="check" />Email vérifié</span>
              : <span className="ac-tag is-warn"><DbIcon name="alert" />Email non vérifié</span>}
            <span className="ac-tag"><DbIcon name="cal" />Membre depuis le {longDate(me.date_joined)}</span>
            {me.is_superuser && <span className="ac-tag"><DbIcon name="shield" />Administrateur</span>}
          </div>
        </div>
        <div className="ac-hero-actions">
          <a className="dh-btn dh-btn-secondary" href={me.profile_url} target="_blank" rel="noopener">
            <DbIcon name="eye" />{me.email_verified ? 'Voir ma page' : 'Aperçu de ma page'}
          </a>
          <Link className="dh-btn dh-btn-primary" to="/app/profil">Modifier mon profil</Link>
        </div>
      </section>

      <div className="ac-grid">
        <section className="dh-card ac-card" aria-labelledby="ac-t-login">
          <div className="dh-card-h"><h2 id="ac-t-login">Connexion</h2></div>
          <Row icon="user" label="Nom d'utilisateur"><b>@{me.username}</b></Row>
          <Row icon="mail" label="Email de connexion">
            <b className="ac-ellipsis">{me.email}</b>
            {me.email_verified ? <span className="ac-pill is-ok">Vérifié</span> : <span className="ac-pill is-warn">À confirmer</span>}
          </Row>
          <Row icon="link" label="Adresse de votre page" action={me.email_verified && (
            <button type="button" className="dh-btn dh-btn-secondary dh-btn-sm" onClick={copyUrl}><DbIcon name="copy" />Copier</button>
          )}>
            <span className="ac-ellipsis">{publicUrl}</span>
          </Row>
        </section>
        <PasswordCard />
      </div>

      {!me.is_superuser && <DangerZone />}
    </div>
  );
}
