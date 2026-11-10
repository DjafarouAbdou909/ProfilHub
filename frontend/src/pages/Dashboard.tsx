import { Link } from 'react-router';

import { api } from '../api';
import { Icon } from '../components/Icon';
import { ShareCard } from '../components/ShareCard';
import { Avatar, Card, PageHeader, StatTile } from '../components/ui';
import { VerifyBanner } from '../components/VerifyBanner';
import { useMe } from '../context';
import { useAsync } from '../useAsync';

const CHECKLIST = [
  { key: 'photo_url', label: 'Ajouter une photo' },
  { key: 'bio', label: 'Écrire une bio' },
  { key: 'has_cv', label: 'Importer votre CV' },
  { key: 'email_contact', label: 'Indiquer un email de contact' },
  { key: 'linkedin', label: 'Ajouter votre LinkedIn' },
] as const;

export default function Dashboard() {
  const me = useMe();
  const { profile } = me;
  const stats = useAsync(api.stats);
  const missing = CHECKLIST.filter((item) => !profile[item.key]);

  return (
    <>
      <PageHeader
        title={`Bonjour ${profile.full_name.split(' ')[0] || me.username} 👋`}
        subtitle="Voici l'activité de votre profil."
        actions={
          <>
            <a href={me.profile_url} target="_blank" rel="noopener" className="btn btn-ghost">
              <Icon name="eye" size={16} /> Voir ma page
            </a>
            <Link to="/app/profil" className="btn btn-primary">Modifier mon profil</Link>
          </>
        }
      />
      <VerifyBanner />

      <div className="stat-grid">
        <StatTile icon="eye" label="Vues totales" value={stats.data?.total ?? 0} />
        <StatTile icon="calendar" label="Aujourd'hui" value={stats.data?.aujourd_hui ?? 0} />
        <StatTile icon="chart" label="7 derniers jours" value={stats.data?.semaine ?? 0} />
        <StatTile icon="qr" label="Scans QR" value={stats.data?.par_source.qr ?? 0} />
      </div>

      <div className="grid-2">
        <Card title="Mon profil" action={<Link to="/app/profil" className="link">Modifier</Link>}>
          <div className="profile-summary">
            <Avatar photoUrl={profile.photo_url} initials={profile.initials} size={64} />
            <div>
              <strong>{profile.display_name}</strong>
              <span>{[profile.poste, profile.localisation].filter(Boolean).join(' · ') || 'Poste non renseigné'}</span>
            </div>
          </div>
          <div className="progress-head">
            <span>Profil complété</span>
            <strong>{profile.completion_percent}%</strong>
          </div>
          <div className="progress"><span style={{ width: `${profile.completion_percent}%` }} /></div>
          {missing.length > 0 ? (
            <ul className="checklist">
              {missing.map((item) => (
                <li key={item.key}>
                  <Link to="/app/profil"><Icon name="alert" size={14} /> {item.label}</Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted">Votre profil est complet. Bravo !</p>
          )}
        </Card>

        <Card title="Mon QR code" action={<Link to="/app/qrcode" className="link">Gérer</Link>}>
          <div className="qr-mini">
            <img src={me.urls.qr_image} alt="Mon QR code" width={148} height={148} />
            <div className="qr-mini-actions">
              <p className="muted">Imprimez-le sur votre badge ou votre CV papier.</p>
              <a className="btn btn-primary btn-sm" href={me.urls.qr_png}><Icon name="download" size={15} /> PNG</a>
              <a className="btn btn-ghost btn-sm" href={me.urls.qr_svg}><Icon name="download" size={15} /> SVG</a>
            </div>
          </div>
        </Card>
      </div>

      <ShareCard me={me} />
    </>
  );
}
