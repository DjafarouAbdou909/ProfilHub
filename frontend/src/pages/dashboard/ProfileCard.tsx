import { useEffect, useState } from 'react';
import { Link } from 'react-router';

import { DbAvatar, DbIcon, type DbIconName } from '../../components/layout/icons';
import type { Me } from '../../types';
import { rise } from './rise';

const ITEMS: { key: 'photo' | 'bio' | 'cv' | 'email_contact' | 'linkedin'; icon: DbIconName; title: string; hint: string }[] = [
  { key: 'photo', icon: 'cam', title: 'Ajouter une photo', hint: 'Mettez un visage sur votre profil' },
  { key: 'bio', icon: 'text', title: 'Écrire une bio', hint: 'Présentez-vous en quelques lignes' },
  { key: 'cv', icon: 'doc', title: 'Importer votre CV', hint: 'Au format PDF, téléchargeable' },
  { key: 'email_contact', icon: 'mail', title: 'Indiquer un email de contact', hint: 'Pour que les recruteurs vous écrivent' },
  { key: 'linkedin', icon: 'link', title: 'Ajouter votre LinkedIn', hint: 'Le lien vers votre profil' },
];

const CIRCUMFERENCE = 2 * Math.PI * 41;

export const profileComplete = ({ profile }: Me) =>
  Boolean(profile.photo_url && profile.bio && profile.has_cv && profile.email_contact && profile.linkedin);

export function ProfileCard({ me, index }: { me: Me; index: number }) {
  const { profile } = me;
  const filled = {
    photo: Boolean(profile.photo_url),
    bio: Boolean(profile.bio),
    cv: profile.has_cv,
    email_contact: Boolean(profile.email_contact),
    linkedin: Boolean(profile.linkedin),
  };
  const missing = ITEMS.filter((item) => !filled[item.key]);
  const done = ITEMS.length - missing.length;
  const pct = Math.round((done / ITEMS.length) * 100);
  const [next, ...rest] = missing;

  // Start empty and animate to the real value after the first paint.
  const [shownPct, setShownPct] = useState(0);
  useEffect(() => {
    const frame = requestAnimationFrame(() => requestAnimationFrame(() => setShownPct(pct)));
    return () => cancelAnimationFrame(frame);
  }, [pct]);

  const role = [profile.poste, profile.ecole, profile.localisation].filter(Boolean).join(' · ');
  const editUrl = (key: string) => `/app/profil#${key}`;

  if (!next) {
    return (
      <section className="dh-card dh-c12 dh-strip dh-rise" style={rise(index)} aria-label="Mon profil">
        <DbAvatar photoUrl={profile.photo_url} initials={profile.initials} size={52} />
        <div className="dh-strip-tx">
          <b>{profile.display_name}</b>
          <span>{role || `@${me.username}`}</span>
        </div>
        <span className="dh-strip-ok"><DbIcon name="check" />Profil complet</span>
        <Link className="dh-btn dh-btn-secondary dh-btn-sm" to="/app/profil">Modifier</Link>
      </section>
    );
  }

  return (
    <section className="dh-card dh-c12 dh-profile dh-rise" style={rise(index)} aria-labelledby="dh-t-profil">
      <div className="dh-card-h">
        <h2 id="dh-t-profil">Mon profil</h2>
        <Link className="dh-lnk" to="/app/profil">Modifier<DbIcon name="arrow" /></Link>
      </div>
      <div className="dh-profile-body">
      <div className="dh-profile-main">
      <div className="dh-who">
        <div className="dh-ring">
          <svg viewBox="0 0 88 88" aria-hidden="true">
            <circle className="tr" cx="44" cy="44" r="41" />
            <circle className="pg" cx="44" cy="44" r="41" strokeDasharray={CIRCUMFERENCE}
              strokeDashoffset={CIRCUMFERENCE * (1 - shownPct / 100)} />
          </svg>
          <DbAvatar photoUrl={profile.photo_url} initials={profile.initials} size={72} />
        </div>
        <div>
          <h3>{profile.display_name}</h3>
          <p className="dh-role">{role || 'Poste non renseigné'}</p>
          <span className="dh-handle">@{me.username}</span>
        </div>
      </div>

      <div className="dh-prog">
        <div className="dh-prog-row">
          <div><b>Profil complété</b><small>{done} sur {ITEMS.length} informations</small></div>
          <span className="dh-pct">{pct} %</span>
        </div>
        <div className="dh-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}
          aria-label="Complétion du profil">
          <i style={{ width: `${shownPct}%` }} />
        </div>
        <div className="dh-steps" aria-hidden="true">
          {ITEMS.map((item, i) => <i key={item.key} className={i < done ? 'on' : undefined} />)}
        </div>
      </div>

      </div>
      <div className="dh-profile-side">
      {next && (
        <div className="dh-next">
          <span className="dh-next-i"><DbIcon name={next.icon} /></span>
          <span className="dh-next-tx">
            <span className="dh-next-k">Prochaine étape</span>
            <b>{next.title}</b>
            <small>{next.hint}</small>
          </span>
          <Link className="dh-btn dh-btn-primary dh-btn-sm" to={editUrl(next.key)}>Ajouter<DbIcon name="arrow" /></Link>
        </div>
      )}

      {rest.length > 0 && (
        <>
          <h3 className="dh-todo-t">Ensuite</h3>
          <ul className="dh-todo">
            {rest.map((item) => (
              <li key={item.key}>
                <Link to={editUrl(item.key)}>
                  <span className="dh-todo-i"><DbIcon name={item.icon} /></span>
                  <span className="dh-todo-tx"><b>{item.title}</b><small>{item.hint}</small></span>
                  <span className="dh-go"><span>Ajouter</span><DbIcon name="arrow" /></span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
      </div>
      </div>
    </section>
  );
}
