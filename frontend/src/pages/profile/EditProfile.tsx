import { useCallback, useEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import { useLocation } from 'react-router';

import { api, ApiError } from '../../api';
import { DbIcon } from '../../components/layout/icons';
import { useApp, useMe } from '../../context';
import type { FieldErrors, Profile, ProfileFields } from '../../types';
import { CompletionCard, LivePreview, type CompletionItem } from './Aside';
import { PhotoCropper } from './PhotoCropper';
import { CvManager, IdentityFields, LinksFields, PhotoStudio, SectionHead, type SectionState } from './sections';
import { isEmail, isPhone, MAX_CV, MAX_PHOTO, MAX_PHOTO_SOURCE, parseUrl, PHOTO_TYPES } from './validation';
import './profile.css';

const TEXT_KEYS: (keyof ProfileFields)[] = [
  'full_name', 'poste', 'ecole', 'localisation', 'email_contact', 'telephone_contact', 'bio', 'linkedin', 'github', 'portfolio',
];
const IDENTITY_KEYS: (keyof ProfileFields)[] = ['full_name', 'poste', 'ecole', 'localisation', 'email_contact', 'telephone_contact', 'bio'];
const LINK_KEYS: (keyof ProfileFields)[] = ['linkedin', 'github', 'portfolio'];

const SECTIONS = [
  { id: 'sec-identite', n: '01', label: 'Identité' },
  { id: 'sec-photo', n: '02', label: 'Photo' },
  { id: 'sec-cv', n: '03', label: 'CV' },
  { id: 'sec-liens', n: '04', label: 'Liens' },
];
// Anchors used by the dashboard checklist that point to a whole section.
const SECTION_ANCHORS: Record<string, string> = { photo: 'sec-photo', cv: 'sec-cv' };

const fieldsOf = (profile: Profile): ProfileFields =>
  Object.fromEntries(TEXT_KEYS.map((key) => [key, profile[key] ?? ''])) as ProfileFields;

const fieldError = (message: string) => [{ message, code: 'client' }];

function clientErrors(values: ProfileFields): FieldErrors {
  const errors: FieldErrors = {};
  if (values.email_contact.trim() && !isEmail(values.email_contact)) {
    errors.email_contact = fieldError('Cette adresse email ne semble pas valide.');
  }
  if (values.telephone_contact.trim() && !isPhone(values.telephone_contact)) {
    errors.telephone_contact = fieldError('Numéro invalide : chiffres, espaces et + uniquement.');
  }
  for (const key of LINK_KEYS) {
    if (values[key].trim() && !parseUrl(values[key])) errors[key] = fieldError("Cette adresse n'est pas une URL valide.");
  }
  return errors;
}

/** Scroll to a field (or its section for file inputs) and focus it. */
function focusField(name: string) {
  const section = SECTION_ANCHORS[name];
  document.getElementById(section ?? name)?.scrollIntoView({ behavior: 'smooth', block: section ? 'start' : 'center' });
  document.getElementById(name)?.focus({ preventScroll: true });
}

export default function EditProfile() {
  const me = useMe();
  const { setProfile, notify } = useApp();
  const { hash } = useLocation();

  const [saved, setSaved] = useState<ProfileFields>(() => fieldsOf(me.profile));
  const [values, setValues] = useState<ProfileFields>(saved);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [photoSource, setPhotoSource] = useState<File | null>(null);
  const [cropping, setCropping] = useState(false);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [cvFile, setCvFile] = useState<File | null>(null);
  const [cvError, setCvError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [savedAt, setSavedAt] = useState<Date | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [active, setActive] = useState(SECTIONS[0].id);

  /* ---------- Derived state ---------- */
  const changed = TEXT_KEYS.filter((key) => values[key] !== saved[key]);
  const changeCount = changed.length + (photoFile ? 1 : 0) + (cvFile ? 1 : 0);
  const dirty = changeCount > 0;
  const liveErrors = useMemo(() => ({ ...clientErrors(values), ...errors }), [values, errors]);
  const hasError = (keys: (keyof ProfileFields)[]) => keys.some((k) => liveErrors[k]?.length);

  const photoUrl = photoPreview ?? me.profile.photo_url;
  const hasCv = me.profile.has_cv || Boolean(cvFile);

  const completion: CompletionItem[] = [
    { key: 'photo', label: 'Ajouter une photo', anchor: 'photo', done: Boolean(photoUrl) },
    { key: 'bio', label: 'Écrire une bio', anchor: 'bio', done: Boolean(values.bio.trim()) },
    { key: 'cv', label: 'Importer votre CV', anchor: 'cv', done: hasCv },
    { key: 'email', label: 'Email de contact', anchor: 'email_contact', done: isEmail(values.email_contact) },
    { key: 'linkedin', label: 'Lien LinkedIn', anchor: 'linkedin', done: Boolean(parseUrl(values.linkedin)) },
  ];

  const sectionState = (keys: (keyof ProfileFields)[], extra: { error?: boolean; dirty?: boolean; done: boolean }) => {
    const state: SectionState = extra.error || hasError(keys) ? 'error'
      : extra.dirty || keys.some((k) => changed.includes(k)) ? 'dirty'
        : extra.done ? 'done' : 'todo';
    return state;
  };
  const identityFilled = IDENTITY_KEYS.filter((k) => values[k].trim()).length;
  const linksFilled = LINK_KEYS.filter((k) => values[k].trim()).length;
  const states = {
    'sec-identite': sectionState(IDENTITY_KEYS, { done: identityFilled === IDENTITY_KEYS.length }),
    'sec-photo': sectionState([], { error: Boolean(photoError || errors.photo), dirty: Boolean(photoFile), done: Boolean(photoUrl) }),
    'sec-cv': sectionState([], { error: Boolean(cvError || errors.cv), dirty: Boolean(cvFile), done: hasCv }),
    'sec-liens': sectionState(LINK_KEYS, { done: linksFilled === LINK_KEYS.length }),
  };
  const stateLabel = (state: SectionState, todo: string, done: string) =>
    ({ error: 'À corriger', dirty: 'Modifié', done, todo })[state];

  /* ---------- Editing ---------- */
  const set = useCallback((name: keyof ProfileFields, value: string) => {
    setValues((v) => ({ ...v, [name]: value }));
    setErrors(({ [name]: _, ...rest }) => rest);
    setFailure(null);
  }, []);

  const replacePreview = (file: File | null) => {
    setPhotoPreview((old) => {
      if (old) URL.revokeObjectURL(old);
      return file ? URL.createObjectURL(file) : null;
    });
  };
  useEffect(() => () => { if (photoPreview) URL.revokeObjectURL(photoPreview); }, [photoPreview]);

  const onPhotoSource = (file: File) => {
    setPhotoError(null);
    if (!PHOTO_TYPES.includes(file.type)) return setPhotoError('Formats acceptés : JPG, PNG ou WEBP.');
    if (file.size > MAX_PHOTO_SOURCE) return setPhotoError("L'image est trop lourde (15 Mo maximum avant recadrage).");
    setPhotoSource(file);
    setCropping(true);
  };
  const onCropped = (file: File) => {
    setCropping(false);
    if (file.size > MAX_PHOTO) return setPhotoError('La photo recadrée dépasse 2 Mo. Essayez une autre image.');
    setPhotoFile(file);
    replacePreview(file);
    setErrors(({ photo: _, ...rest }) => rest);
    setFailure(null);
  };
  const discardPhoto = () => {
    setPhotoFile(null);
    setPhotoSource(null);
    replacePreview(null);
    setPhotoError(null);
  };

  const onCvFile = (file: File) => {
    setCvError(null);
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      return setCvError('Seuls les fichiers PDF sont acceptés.');
    }
    if (file.size > MAX_CV) return setCvError('Le fichier ne doit pas dépasser 5 Mo.');
    setCvFile(file);
    setErrors(({ cv: _, ...rest }) => rest);
    setFailure(null);
  };

  const reset = () => {
    setValues(saved);
    setErrors({});
    setFailure(null);
    discardPhoto();
    setCvFile(null);
    setCvError(null);
  };

  /* ---------- Saving ---------- */
  const saveRef = useRef<() => void>(() => undefined);
  const save = async () => {
    if (!dirty || saving) return;
    const invalid = clientErrors(values);
    if (Object.keys(invalid).length) {
      setErrors(invalid);
      setFailure('Corrigez les champs signalés avant d’enregistrer.');
      focusField(Object.keys(invalid)[0]);
      return;
    }
    setSaving(true);
    setFailure(null);
    try {
      let profile: Profile;
      if (photoFile || cvFile) {
        const body = new FormData();
        TEXT_KEYS.forEach((key) => body.append(key, values[key]));
        if (photoFile) body.append('photo', photoFile);
        if (cvFile) body.append('cv', cvFile);
        setProgress(0);
        profile = await api.uploadProfile(body, setProgress);
      } else {
        profile = await api.updateProfile({ ...values });
      }
      setProfile(profile);
      const next = fieldsOf(profile);
      setSaved(next);
      setValues(next);
      setErrors({});
      setCvFile(null);
      setPhotoFile(null);
      setPhotoSource(null);
      replacePreview(null);
      setSavedAt(new Date());
      notify('Profil enregistré');
    } catch (err) {
      const fields = err instanceof ApiError ? err.fieldErrors : {};
      if (Object.keys(fields).length) {
        setErrors(fields);
        setFailure('Certaines informations sont à corriger.');
        focusField(Object.keys(fields)[0]);
      } else {
        const message = err instanceof Error ? err.message : 'Enregistrement impossible.';
        setFailure(message);
        notify(message, 'error');
      }
    } finally {
      setSaving(false);
      setProgress(null);
    }
  };
  saveRef.current = save;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        saveRef.current();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  /* ---------- Navigation ---------- */
  useEffect(() => {
    const anchor = decodeURIComponent(hash.slice(1));
    if (anchor) window.setTimeout(() => focusField(anchor), 50);
  }, [hash]);

  useEffect(() => {
    const spy = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: '-35% 0px -55% 0px' },
    );
    SECTIONS.forEach(({ id }) => {
      const el = document.getElementById(id);
      if (el) spy.observe(el);
    });
    return () => spy.disconnect();
  }, []);

  const goTo = (id: string) => (e: MouseEvent) => {
    e.preventDefault();
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  /* ---------- Save bar ---------- */
  const barState = saving ? 'saving' : failure ? 'error' : dirty ? 'dirty' : 'clean';
  const barText = saving
    ? progress !== null ? `Importation… ${Math.round(progress * 100)} %` : 'Enregistrement…'
    : failure ?? (dirty
      ? `${changeCount} modification${changeCount > 1 ? 's' : ''} non enregistrée${changeCount > 1 ? 's' : ''}`
      : savedAt
        ? `Enregistré à ${savedAt.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`
        : 'Tout est enregistré');

  const barShort = saving
    ? progress !== null ? `${Math.round(progress * 100)} %` : 'Envoi…'
    : failure ? 'Erreur' : dirty ? `${changeCount} modif.` : 'Enregistré';

  const role = [values.poste, values.localisation].map((v) => v.trim()).filter(Boolean).join(' · ');

  return (
    <div className="pe">
      <header className="pe-head">
        <div>
          <span className="pe-eyebrow">Profil public</span>
          <h1>Modifier mon profil</h1>
          <p>Ce que voient les recruteurs quand ils scannent votre QR code. Les changements sont publiés dès l'enregistrement.</p>
        </div>
        <a className="pe-btn pe-btn-secondary" href={me.profile_url} target="_blank" rel="noopener">
          <DbIcon name="eye" />Voir ma page
        </a>
      </header>

      <div className="pe-layout">
        <div className="pe-grid">
          <div className="pe-main">
            <nav className="pe-tabs" aria-label="Sections du profil">
              {SECTIONS.map((s) => {
                const state = states[s.id as keyof typeof states];
                return (
                  <a key={s.id} href={`#${s.id}`} onClick={goTo(s.id)} className={active === s.id ? 'is-active' : undefined}
                    aria-current={active === s.id ? 'true' : undefined}>
                    <small>{s.n}</small>{s.label}
                    {(state === 'dirty' || state === 'error') && <span className={`pe-tab-dot is-${state}`} aria-label={state === 'error' ? 'à corriger' : 'modifié'} />}
                  </a>
                );
              })}
            </nav>

            <div className="pe-panel">
              <section className="pe-sec" id="sec-identite" aria-labelledby="pe-h-identite">
                <SectionHead index="01" title="Identité" state={states['sec-identite']}
                  text="Votre nom, votre poste et quelques lignes pour vous présenter."
                  label={stateLabel(states['sec-identite'], `${identityFilled}/5 renseignés`, 'Complet')} />
                <IdentityFields values={values} set={set} errors={errors} />
              </section>

              <section className="pe-sec" id="sec-photo">
                <SectionHead index="02" title="Photo de profil" state={states['sec-photo']}
                  text="Un visage rend votre profil plus mémorable. Elle s'affiche en cercle."
                  label={stateLabel(states['sec-photo'], 'Manquante', 'Ajoutée')} />
                <PhotoStudio me={me} displayName={values.full_name.trim() || me.username} role={role}
                  preview={photoPreview} pending={photoFile} progress={photoFile ? progress : null}
                  error={photoError ?? errors.photo?.[0]?.message ?? null}
                  onFile={onPhotoSource} onRecrop={() => photoSource && setCropping(true)} onDiscard={discardPhoto} />
              </section>

              <section className="pe-sec" id="sec-cv">
                <SectionHead index="03" title="CV" state={states['sec-cv']}
                  text="Votre document de référence. Les visiteurs le consultent et le téléchargent depuis votre page."
                  label={stateLabel(states['sec-cv'], 'Manquant', 'En ligne')} />
                <CvManager cvUrl={me.profile.cv_url} pending={cvFile} progress={cvFile ? progress : null}
                  error={cvError ?? errors.cv?.[0]?.message ?? null} onFile={onCvFile}
                  onDiscard={() => { setCvFile(null); setCvError(null); }} />
              </section>

              <section className="pe-sec" id="sec-liens">
                <SectionHead index="04" title="Liens professionnels" state={states['sec-liens']}
                  text="Ils apparaissent sous forme de boutons sur votre page publique."
                  label={stateLabel(states['sec-liens'], `${linksFilled}/3 renseignés`, 'Complet')} />
                <LinksFields values={values} set={set} errors={errors} />
              </section>
            </div>

            <div className="pe-bar" data-state={barState} role="status" aria-live="polite">
              <div className="pe-bar-status">
                <span className="pe-bar-dot" aria-hidden="true" />
                <span className="pe-bar-long">{barText}</span>
                <span className="pe-bar-short" aria-hidden="true">{barShort}</span>
                {saving && progress !== null && (
                  <span className="pe-bar-progress" aria-hidden="true"><i style={{ width: `${progress * 100}%` }} /></span>
                )}
              </div>
              <kbd>Ctrl S</kbd>
              <button type="button" className="pe-btn pe-btn-quiet" onClick={reset} disabled={!dirty || saving}>Annuler</button>
              <button type="button" className="pe-btn pe-btn-primary" onClick={save} disabled={!dirty || saving}>
                {saving ? 'Enregistrement…' : 'Enregistrer'}
              </button>
            </div>
          </div>

          <aside className="pe-aside">
            <CompletionCard items={completion} />
            <LivePreview me={me} values={values} photo={photoUrl} hasCv={hasCv} />
          </aside>
        </div>
      </div>

      {cropping && photoSource && (
        <PhotoCropper file={photoSource} onCancel={() => setCropping(false)} onConfirm={onCropped} />
      )}
    </div>
  );
}
