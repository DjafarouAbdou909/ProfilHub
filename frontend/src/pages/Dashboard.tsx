import { Link } from 'react-router';

import { api } from '../api';
import { DbIcon } from '../components/layout/icons';
import { ErrorBox } from '../components/ui';
import { VerifyBanner } from '../components/VerifyBanner';
import { useMe } from '../context';
import { useAsync } from '../useAsync';
import { Kpis } from './dashboard/Kpis';
import { ProfileCard, profileComplete } from './dashboard/ProfileCard';
import { rise } from './dashboard/rise';
import { ShareHub } from './dashboard/ShareHub';
import './dashboard.css';

function todayLabel(now: Date) {
  const label = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }).format(now);
  return label.charAt(0).toUpperCase() + label.slice(1);
}

export default function Dashboard() {
  const me = useMe();
  const stats = useAsync(api.stats, [], { live: true });
  const now = new Date();
  const greeting = now.getHours() >= 18 || now.getHours() < 5 ? 'Bonsoir,' : 'Bonjour,';
  const firstName = me.profile.full_name.split(' ')[0] || me.username;

  return (
    <div className="dh">
      <div className="dh-head dh-rise" style={rise(0)}>
        <div>
          <span className="dh-eyebrow">{todayLabel(now)}</span>
          <h1><span>{greeting}</span> {firstName}</h1>
          <p>Voici l'activité de votre profil.</p>
        </div>
        <div className="dh-head-actions">
          <a className="dh-btn dh-btn-secondary" href={me.profile_url} target="_blank" rel="noopener">
            <DbIcon name="eye" />{me.email_verified ? 'Voir ma page' : 'Aperçu de ma page'}
          </a>
          <Link className="dh-btn dh-btn-primary" to="/app/profil">Modifier mon profil</Link>
        </div>
      </div>

      <VerifyBanner style={rise(1)} />
      {stats.error && <ErrorBox message={stats.error} onRetry={stats.reload} />}
      <Kpis stats={stats.data} startIndex={2} />

      <div className="dh-grid">
        {profileComplete(me) ? (
          <><ShareHub me={me} index={6} /><ProfileCard me={me} index={7} /></>
        ) : (
          <><ProfileCard me={me} index={6} /><ShareHub me={me} index={7} /></>
        )}
      </div>
    </div>
  );
}
