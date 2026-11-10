import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router';

import { api, ApiError } from '../api';
import { Icon } from '../components/Icon';
import { Avatar, Card, PageHeader } from '../components/ui';
import { useApp, useMe } from '../context';
import type { FieldErrors, ProfileFields } from '../types';

const MAX_PHOTO = 2 * 1024 * 1024;
const MAX_CV = 5 * 1024 * 1024;
const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

type TextField = keyof ProfileFields;

const FIELDS: { name: TextField; label: string; type?: string; placeholder: string; wide?: boolean }[] = [
  { name: 'full_name', label: 'Nom complet', placeholder: 'Kouassi Konan' },
  { name: 'poste', label: 'Poste / Titre', placeholder: 'Développeur Full Stack' },
  { name: 'localisation', label: 'Localisation', placeholder: "Abidjan, Côte d'Ivoire" },
  { name: 'email_contact', label: 'Email de contact public', type: 'email', placeholder: 'contact@exemple.com' },
];
const LINKS: { name: TextField; label: string; placeholder: string }[] = [
  { name: 'linkedin', label: 'LinkedIn', placeholder: 'https://linkedin.com/in/votre-profil' },
  { name: 'github', label: 'GitHub', placeholder: 'https://github.com/votre-pseudo' },
  { name: 'portfolio', label: 'Portfolio', placeholder: 'https://votre-site.com' },
];

function FieldError({ errors, name }: { errors: FieldErrors; name: string }) {
  const list = errors[name];
  return list?.length ? <p className="field-error">{list[0].message}</p> : null;
}

export default function EditProfile() {
  const me = useMe();
  const { setProfile, notify } = useApp();
  const navigate = useNavigate();
  const { hash } = useLocation();
  const { profile } = me;

  // Links such as /app/profil#bio scroll to and focus the matching field.
  useEffect(() => {
    const field = hash ? document.getElementById(decodeURIComponent(hash.slice(1))) : null;
    if (!field) return;
    field.scrollIntoView({ behavior: 'smooth', block: 'center' });
    field.focus({ preventScroll: true });
  }, [hash]);

  const [values, setValues] = useState<ProfileFields>(() => ({
    full_name: profile.full_name,
    poste: profile.poste,
    localisation: profile.localisation,
    bio: profile.bio,
    email_contact: profile.email_contact,
    linkedin: profile.linkedin,
    github: profile.github,
    portfolio: profile.portfolio,
  }));
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [cv, setCv] = useState<File | null>(null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => () => {
    if (photoPreview) URL.revokeObjectURL(photoPreview);
  }, [photoPreview]);

  const onText = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
  };

  const fail = (field: string, message: string) => setErrors((e) => ({ ...e, [field]: [{ message, code: 'client' }] }));

  const onPhoto = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    setErrors(({ photo: _, ...rest }) => rest);
    if (file && !PHOTO_TYPES.includes(file.type)) return fail('photo', 'Formats acceptés : JPG, PNG, WEBP.');
    if (file && file.size > MAX_PHOTO) return fail('photo', 'La photo ne doit pas dépasser 2 Mo.');
    setPhoto(file);
    setPhotoPreview(file ? URL.createObjectURL(file) : null);
  };

  const onCv = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    setErrors(({ cv: _, ...rest }) => rest);
    if (file && !file.name.toLowerCase().endsWith('.pdf')) return fail('cv', 'Seuls les fichiers PDF sont acceptés.');
    if (file && file.size > MAX_CV) return fail('cv', 'Le fichier ne doit pas dépasser 5 Mo.');
    setCv(file);
  };

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setErrors({});
    const body = new FormData();
    Object.entries(values).forEach(([key, value]) => body.append(key, value));
    if (photo) body.append('photo', photo);
    if (cv) body.append('cv', cv);
    try {
      setProfile(await api.updateProfile(body));
      notify('Profil mis à jour avec succès !');
      navigate('/app');
    } catch (err) {
      if (err instanceof ApiError && Object.keys(err.fieldErrors).length) {
        setErrors(err.fieldErrors);
        notify('Veuillez corriger les erreurs indiquées.', 'error');
      } else {
        notify(err instanceof Error ? err.message : 'Enregistrement impossible.', 'error');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageHeader title="Mon profil" subtitle="Ces informations apparaissent sur votre page publique." />
      <form className="form" onSubmit={onSubmit} noValidate>
        <FieldError errors={errors} name="__all__" />

        <Card title="Identité">
          <div className="form-grid">
            {FIELDS.map((field) => (
              <label key={field.name} className="field">
                <span>{field.label}</span>
                <input
                  id={field.name}
                  name={field.name}
                  type={field.type ?? 'text'}
                  value={values[field.name]}
                  onChange={onText}
                  placeholder={field.placeholder}
                  maxLength={100}
                  aria-invalid={Boolean(errors[field.name])}
                />
                <FieldError errors={errors} name={field.name} />
              </label>
            ))}
            <label className="field field-wide">
              <span>Bio</span>
              <textarea id="bio" name="bio" rows={4} value={values.bio} onChange={onText}
                placeholder="Parlez de vous en quelques lignes…" />
              <FieldError errors={errors} name="bio" />
            </label>
          </div>
          {values.email_contact === '' && (
            <p className="hint">Sans email de contact, le bouton « Envoyer un email » n'apparaît pas sur votre page.</p>
          )}
        </Card>

        <div className="grid-2">
          <Card title="Photo de profil">
            <div className="upload-row">
              <Avatar photoUrl={photoPreview ?? profile.photo_url} initials={profile.initials} size={72} />
              <label className="upload">
                <Icon name="upload" size={16} />
                <span>{photo ? photo.name : 'Choisir une image'}</span>
                <input id="photo" type="file" accept={PHOTO_TYPES.join(',')} onChange={onPhoto} />
              </label>
            </div>
            <p className="hint">JPG, PNG ou WEBP, 2 Mo maximum. Les métadonnées (GPS…) sont supprimées.</p>
            <FieldError errors={errors} name="photo" />
          </Card>

          <Card title="CV (PDF)">
            {profile.cv_url && !cv && (
              <a className="current-file" href={profile.cv_url} target="_blank" rel="noopener">
                <Icon name="file" size={16} /> CV actuel
              </a>
            )}
            <label className="upload">
              <Icon name="upload" size={16} />
              <span>{cv ? cv.name : profile.has_cv ? 'Remplacer le CV' : 'Importer un CV'}</span>
              <input id="cv" type="file" accept="application/pdf" onChange={onCv} />
            </label>
            <p className="hint">PDF uniquement, 5 Mo maximum.</p>
            <FieldError errors={errors} name="cv" />
          </Card>
        </div>

        <Card title="Liens">
          <div className="form-grid">
            {LINKS.map((field) => (
              <label key={field.name} className="field">
                <span>{field.label}</span>
                <input id={field.name} name={field.name} type="url" value={values[field.name]} onChange={onText}
                  placeholder={field.placeholder} aria-invalid={Boolean(errors[field.name])} />
                <FieldError errors={errors} name={field.name} />
              </label>
            ))}
          </div>
        </Card>

        <div className="form-actions">
          <button type="button" className="btn btn-ghost" onClick={() => navigate('/app')}>Annuler</button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Enregistrement…' : 'Enregistrer'}
          </button>
        </div>
      </form>
    </>
  );
}
