import { useState, type ChangeEvent, type DragEvent, type ReactNode } from 'react';

import { DbAvatar, DbIcon } from '../../components/layout/icons';
import type { FieldErrors, Me, ProfileFields } from '../../types';
import { GitHubMark, LinkedInMark } from './brands';
import { Field, type FieldMessage } from './Field';
import { formatSize, hostMatches, isEmail, isPhone, parseUrl, PHOTO_TYPES, TEXT_MAX } from './validation';

export type SectionState = 'done' | 'todo' | 'dirty' | 'error';

export function SectionHead({ index, title, text, state, label }: {
  index: string; title: string; text: string; state: SectionState; label: string;
}) {
  const icon = state === 'done' ? 'check' : state === 'error' ? 'alert' : null;
  return (
    <div className="pe-sec-h">
      <div>
        <span className="pe-sec-n">{index}</span>
        <h2>{title}</h2>
        <p>{text}</p>
      </div>
      <span className={`pe-pill is-${state}`}>{icon && <DbIcon name={icon} />}{label}</span>
    </div>
  );
}

const serverMessage = (errors: FieldErrors, name: string): FieldMessage | null => {
  const list = errors[name];
  return list?.length ? { tone: 'error', text: list.map((e) => e.message).join(' ') } : null;
};

/* ---------------------------------------------------------------- Identity */

interface IdentityProps {
  values: ProfileFields;
  set: (name: keyof ProfileFields, value: string) => void;
  errors: FieldErrors;
}

function bioLevel(length: number) {
  if (length === 0) return { level: 'empty', text: 'Idéalement entre 80 et 400 caractères' };
  if (length < 80) return { level: 'short', text: 'Un peu court' };
  if (length <= 400) return { level: 'good', text: 'Longueur idéale' };
  return { level: 'long', text: 'Un peu long, les visiteurs lisent en diagonale' };
}

export function IdentityFields({ values, set, errors }: IdentityProps) {
  const emailInvalid = values.email_contact.trim() !== '' && !isEmail(values.email_contact);
  const phoneInvalid = values.telephone_contact.trim() !== '' && !isPhone(values.telephone_contact);
  const bio = bioLevel(values.bio.trim().length);

  return (
    <div className="pe-fields">
      <Field id="full_name" label="Nom complet" icon={<DbIcon name="user" />} value={values.full_name}
        onChange={(v) => set('full_name', v)} maxLength={TEXT_MAX} placeholder="Ex. Amara Koné" autoComplete="name"
        valid={values.full_name.trim().length > 1} message={serverMessage(errors, 'full_name')} />
      <Field id="poste" label="Poste ou titre" icon={<DbIcon name="briefcase" />} value={values.poste}
        onChange={(v) => set('poste', v)} maxLength={TEXT_MAX} placeholder="Ex. Analyste de données" autoComplete="organization-title"
        valid={values.poste.trim().length > 1} message={serverMessage(errors, 'poste')} />
      <Field id="ecole" label="École ou université" icon={<DbIcon name="school" />} value={values.ecole}
        onChange={(v) => set('ecole', v)} maxLength={TEXT_MAX} placeholder="Ex. ESATIC, INP-HB, Université FHB"
        valid={values.ecole.trim().length > 1} message={serverMessage(errors, 'ecole')
          ?? (values.ecole ? null : { tone: 'help', text: 'Affichée sur votre page et sur votre carte ProfilHub.' })} />
      <Field id="localisation" label="Localisation" icon={<DbIcon name="pin" />} value={values.localisation}
        onChange={(v) => set('localisation', v)} maxLength={TEXT_MAX} placeholder="Ex. Abidjan, Côte d'Ivoire"
        valid={values.localisation.trim().length > 1} message={serverMessage(errors, 'localisation')} />
      <Field id="email_contact" type="email" label="Email de contact public" icon={<DbIcon name="mail" />}
        value={values.email_contact} onChange={(v) => set('email_contact', v)} placeholder="vous@exemple.com" autoComplete="email"
        valid={isEmail(values.email_contact)}
        message={serverMessage(errors, 'email_contact')
          ?? (emailInvalid ? { tone: 'error', text: 'Cette adresse email ne semble pas valide.' } : null)
          ?? (values.email_contact ? null : { tone: 'help', text: "Sans email, le bouton « Me contacter » n'apparaît pas sur votre page." })} />

      <Field id="telephone_contact" type="tel" inputMode="tel" label="Téléphone de contact public" icon={<DbIcon name="phone" />}
        value={values.telephone_contact} onChange={(v) => set('telephone_contact', v)} maxLength={20}
        placeholder="+225 07 01 02 03 04" autoComplete="tel"
        valid={isPhone(values.telephone_contact)}
        message={serverMessage(errors, 'telephone_contact')
          ?? (phoneInvalid ? { tone: 'error', text: 'Numéro invalide : chiffres, espaces et + uniquement.' } : null)
          ?? (values.telephone_contact ? null : { tone: 'help', text: "Ajoute un bouton « Appeler » sur votre page et le numéro à votre fiche contact." })} />

      <div className={`pe-field pe-wide${errors.bio?.length ? ' is-error' : ''}`}>
        <div className="pe-label">
          <label htmlFor="bio">Bio<span className="pe-opt">Facultatif</span></label>
        </div>
        <div className="pe-bio">
          <textarea id="bio" className="pe-textarea" rows={5} value={values.bio}
            placeholder="Qui êtes-vous, que cherchez-vous ? Deux ou trois phrases suffisent."
            onChange={(e) => {
              set('bio', e.target.value);
              e.target.style.height = 'auto';
              e.target.style.height = `${e.target.scrollHeight}px`;
            }} />
          <div className="pe-bio-foot">
            <span className="pe-meter" data-level={bio.level}>
              <span className="pe-meter-bars" aria-hidden="true"><i /><i /><i /></span>
              {bio.text}
            </span>
            <span className="pe-count">{values.bio.length} caractères</span>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- Drop zone */

function useDrop(onFile: (file: File) => void) {
  const [over, setOver] = useState(false);
  return {
    over,
    handlers: {
      onDragOver: (e: DragEvent) => { e.preventDefault(); setOver(true); },
      onDragLeave: () => setOver(false),
      onDrop: (e: DragEvent) => {
        e.preventDefault();
        setOver(false);
        const file = e.dataTransfer.files?.[0];
        if (file) onFile(file);
      },
    },
  };
}

const pickFile = (onFile: (file: File) => void) => (e: ChangeEvent<HTMLInputElement>) => {
  const file = e.target.files?.[0];
  e.target.value = '';
  if (file) onFile(file);
};

/* ---------------------------------------------------------------- Photo */

interface PhotoProps {
  me: Me;
  displayName: string;
  role: string;
  preview: string | null;
  pending: File | null;
  progress: number | null;
  error: string | null;
  onFile: (file: File) => void;
  onRecrop: () => void;
  onDiscard: () => void;
}

const RING = 2 * Math.PI * 74;

export function PhotoStudio({ me, displayName, role, preview, pending, progress, error, onFile, onRecrop, onDiscard }: PhotoProps) {
  const drop = useDrop(onFile);
  const uploading = progress !== null && pending !== null;
  return (
    <div className="pe-studio">
      <div className="pe-stage">
        <div className="pe-portrait">
          <DbAvatar photoUrl={preview ?? me.profile.photo_url} initials={me.profile.initials} size={136} />
          {uploading && (
            <svg className="pe-progress" viewBox="0 0 152 152" aria-hidden="true">
              <circle className="tr" cx="76" cy="76" r="74" />
              <circle className="pg" cx="76" cy="76" r="74" strokeDasharray={RING} strokeDashoffset={RING * (1 - progress)} />
            </svg>
          )}
          <label className="pe-portrait-edit" title="Changer la photo">
            <DbIcon name="cam" />
            <input type="file" accept={PHOTO_TYPES.join(',')} onChange={pickFile(onFile)}
              aria-label="Changer la photo" style={{ position: 'absolute', width: 1, height: 1, opacity: 0 }} />
          </label>
        </div>
        <div>
          <b>{displayName}</b>
          <small>{role || 'Votre poste apparaîtra ici'}</small>
        </div>
      </div>

      <div className="pe-photo-side">
        {pending ? (
          <div className="pe-pending">
            <DbIcon name="crop" />
            <span>
              <b>{uploading ? `Importation… ${Math.round(progress * 100)} %` : 'Nouvelle photo prête'}</b>
              <small>{uploading ? 'Ne fermez pas la page.' : `Recadrée en carré · ${formatSize(pending.size)} · enregistrez pour la publier`}</small>
            </span>
            {!uploading && (
              <>
                <button type="button" className="pe-btn pe-btn-quiet" onClick={onRecrop}>Recadrer</button>
                <button type="button" className="pe-btn pe-btn-quiet" onClick={onDiscard} aria-label="Annuler la nouvelle photo">
                  <DbIcon name="x" />
                </button>
              </>
            )}
          </div>
        ) : null}
        <label className={`pe-drop${drop.over ? ' is-over' : ''}`} {...drop.handlers}>
          <input id="photo" type="file" accept={PHOTO_TYPES.join(',')} onChange={pickFile(onFile)} />
          <span className="pe-drop-i"><DbIcon name="upload" /></span>
          <b>Glissez une image ici ou <u>parcourez</u></b>
          <small>JPG, PNG ou WEBP. Recadrée en carré avant l'envoi, 2 Mo maximum une fois recadrée.</small>
        </label>
        {error && <p className="pe-help is-error"><DbIcon name="alert" />{error}</p>}
        <p className="pe-help"><DbIcon name="info" />Les métadonnées de l'image (position GPS, appareil) sont supprimées.</p>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- CV */

interface CvProps {
  cvUrl: string | null;
  pending: File | null;
  progress: number | null;
  error: string | null;
  onFile: (file: File) => void;
  onDiscard: () => void;
}

function FileButton({ children, onFile }: { children: ReactNode; onFile: (file: File) => void }) {
  return (
    <label className="pe-btn pe-btn-secondary pe-btn-sm pe-file-label">
      {children}
      <input type="file" accept="application/pdf" onChange={pickFile(onFile)} />
    </label>
  );
}

export function CvManager({ cvUrl, pending, progress, error, onFile, onDiscard }: CvProps) {
  const drop = useDrop(onFile);
  const uploading = progress !== null && pending !== null;

  if (!cvUrl && !pending) {
    return (
      <>
        <label className={`pe-drop${drop.over ? ' is-over' : ''}`} {...drop.handlers}>
          <input id="cv" type="file" accept="application/pdf" onChange={pickFile(onFile)} />
          <span className="pe-drop-i"><DbIcon name="doc" /></span>
          <b>Glissez votre CV ici ou <u>parcourez</u></b>
          <small>PDF uniquement, 5 Mo maximum. Les recruteurs pourront le consulter et le télécharger.</small>
        </label>
        {error && <p className="pe-help is-error"><DbIcon name="alert" />{error}</p>}
      </>
    );
  }

  const status = uploading
    ? { cls: 'is-dirty', text: `Importation… ${Math.round(progress * 100)} %` }
    : pending
      ? { cls: 'is-dirty', text: 'En attente d’enregistrement' }
      : { cls: 'is-done', text: 'En ligne' };

  return (
    <div {...drop.handlers}>
      <div className={`pe-doc${drop.over ? ' is-over' : ''}`}>
        <div className="pe-paper" aria-hidden="true"><i /><i /><i /><i /><em>PDF</em></div>
        <div className="pe-doc-tx">
          <b>{pending ? pending.name : 'CV publié sur votre profil'}</b>
          <div className="pe-doc-meta">
            <span>PDF</span>
            {pending && <span>{formatSize(pending.size)}</span>}
            <span className={`pe-pill ${status.cls}`}>{status.text}</span>
          </div>
          {uploading ? (
            <div className="pe-doc-progress" role="progressbar" aria-valuemin={0} aria-valuemax={100}
              aria-valuenow={Math.round(progress * 100)} aria-label="Importation du CV">
              <i style={{ width: `${progress * 100}%` }} />
            </div>
          ) : (
            <div className="pe-doc-actions">
              {cvUrl && !pending && (
                <a className="pe-btn pe-btn-secondary pe-btn-sm" href={cvUrl} target="_blank" rel="noopener">
                  <DbIcon name="ext" />Ouvrir
                </a>
              )}
              <FileButton onFile={onFile}><DbIcon name="upload" />{pending ? 'Choisir un autre fichier' : 'Remplacer'}</FileButton>
              {pending && (
                <button type="button" className="pe-btn pe-btn-quiet" onClick={onDiscard}>
                  {cvUrl ? 'Garder le CV actuel' : 'Retirer'}
                </button>
              )}
            </div>
          )}
        </div>
      </div>
      <input id="cv" type="file" accept="application/pdf" onChange={pickFile(onFile)} hidden />
      {error && <p className="pe-help is-error"><DbIcon name="alert" />{error}</p>}
      <p className="pe-help"><DbIcon name="info" />PDF uniquement, 5 Mo maximum. Glissez un fichier sur la fiche pour le remplacer.</p>
    </div>
  );
}

/* ---------------------------------------------------------------- Links */

const LINKS = [
  { name: 'linkedin', label: 'LinkedIn', hint: 'Votre profil professionnel', domain: 'linkedin.com',
    placeholder: 'linkedin.com/in/votre-profil', brand: 'is-linkedin', mark: <LinkedInMark /> },
  { name: 'github', label: 'GitHub', hint: 'Vos projets et contributions', domain: 'github.com',
    placeholder: 'github.com/votre-pseudo', brand: 'is-github', mark: <GitHubMark /> },
  { name: 'portfolio', label: 'Portfolio', hint: 'Votre site personnel', domain: null,
    placeholder: 'votre-site.com', brand: 'is-portfolio', mark: null },
] as const;

export function LinksFields({ values, set, errors }: IdentityProps) {
  return (
    <div className="pe-links">
      {LINKS.map((link) => {
        const value = values[link.name];
        const url = parseUrl(value);
        let message = serverMessage(errors, link.name);
        if (!message && value.trim() && !url) message = { tone: 'error', text: "Cette adresse n'est pas une URL valide." };
        if (!message && url && link.domain && !hostMatches(url, link.domain)) {
          message = { tone: 'warn', text: `Ce lien ne pointe pas vers ${link.domain}.` };
        }
        return (
          <div className="pe-link" key={link.name}>
            <div className="pe-link-id">
              <span className={`pe-brand ${link.brand}`}>{link.mark ?? <DbIcon name="globe" />}</span>
              <span><b>{link.label}</b><small>{link.hint}</small></span>
            </div>
            <div>
              <div className="pe-link-row">
                <Field id={link.name} label={link.label} hideLabel type="url" inputMode="url" value={value}
                  onChange={(v) => set(link.name, v)} placeholder={link.placeholder} autoComplete="url"
                  valid={Boolean(url) && message?.tone !== 'warn'} message={null} />
                <a className={`pe-btn pe-btn-secondary pe-open${url ? '' : ' is-disabled'}`} href={url?.href}
                  target="_blank" rel="noopener" aria-label={`Ouvrir le lien ${link.label}`} aria-disabled={!url}
                  onClick={(e) => { if (!url) e.preventDefault(); }}>
                  <DbIcon name="ext" />
                </a>
              </div>
              {message && (
                <p className={`pe-help${message.tone === 'help' ? '' : ` is-${message.tone}`}`}>
                  <DbIcon name="alert" />{message.text}
                </p>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
