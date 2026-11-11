import { DbAvatar, DbIcon } from '../../components/layout/icons';
import type { Me, ProfileFields } from '../../types';
import { parseUrl } from './validation';

export interface CompletionItem {
  key: string;
  label: string;
  anchor: string;
  done: boolean;
}

const RING = 2 * Math.PI * 27;

export function CompletionCard({ items }: { items: CompletionItem[] }) {
  const done = items.filter((i) => i.done).length;
  const pct = Math.round((done / items.length) * 100);
  const remaining = items.length - done;
  return (
    <section className="pe-progress-card" aria-label="Complétion du profil">
      <div className="pe-progress-top">
        <div className="pe-ring" role="img" aria-label={`Profil complété à ${pct} %`}>
          <svg viewBox="0 0 64 64" aria-hidden="true">
            <circle className="tr" cx="32" cy="32" r="27" />
            <circle className="pg" cx="32" cy="32" r="27" strokeDasharray={RING} strokeDashoffset={RING * (1 - pct / 100)} />
          </svg>
          <span>{pct}%</span>
        </div>
        <div>
          <b>{remaining ? 'Profil à compléter' : 'Profil complet'}</b>
          <small>{remaining ? `Encore ${remaining} élément${remaining > 1 ? 's' : ''} pour un profil complet` : 'Il est prêt à être partagé.'}</small>
        </div>
      </div>
      <ul className="pe-check">
        {items.map((item) => (
          <li key={item.key} className={item.done ? 'is-done' : undefined}>
            <a href={`#${item.anchor}`}>
              <i>{item.done && <DbIcon name="check" />}</i>
              {item.label}
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function LivePreview({ me, values, photo, hasCv }: {
  me: Me;
  values: ProfileFields;
  photo: string | null;
  hasCv: boolean;
}) {
  const name = values.full_name.trim() || me.username;
  const role = [values.poste, values.ecole, values.localisation].map((v) => v.trim()).filter(Boolean).join(' · ');
  const links = [
    parseUrl(values.linkedin) && 'LinkedIn',
    parseUrl(values.github) && 'GitHub',
    parseUrl(values.portfolio) && 'Portfolio',
  ].filter(Boolean) as string[];
  const initials = name.split(/\s+/).map((p) => p[0]).join('').slice(0, 2).toUpperCase();

  return (
    <section className="pe-preview" aria-label="Aperçu de votre page publique">
      <div className="pe-preview-h"><span>Aperçu</span><span className="pe-live">En direct</span></div>
      <div className="pe-pv-cover" />
      <div className="pe-pv-body">
        <DbAvatar photoUrl={photo} initials={initials || me.profile.initials} size={60} />
        <div className="pe-pv-name">{name}</div>
        <div className="pe-pv-role">{role || 'Poste · Localisation'}</div>
        <p className={`pe-pv-bio${values.bio.trim() ? '' : ' pe-pv-empty'}`}>
          {values.bio.trim() || 'Votre bio apparaîtra ici.'}
        </p>
        {(hasCv || values.email_contact.trim() || values.telephone_contact.trim()) && (
          <div className="pe-pv-actions">
            {hasCv && <span className="is-primary">Télécharger le CV</span>}
            {values.telephone_contact.trim() && <span className={hasCv ? 'is-ghost' : 'is-primary'}>Appeler</span>}
            {values.email_contact.trim() && <span className="is-ghost">Me contacter</span>}
          </div>
        )}
        {links.length > 0 && <div className="pe-pv-links">{links.map((l) => <span key={l}>{l}</span>)}</div>}
      </div>
    </section>
  );
}
