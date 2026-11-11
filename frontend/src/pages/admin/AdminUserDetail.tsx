import { Link, useParams } from 'react-router';

import { api } from '../../api';
import { Icon } from '../../components/Icon';
import { Avatar, Card, ErrorBox, formatDateTime, PageHeader, Spinner } from '../../components/ui';
import { useAsync } from '../../useAsync';

export default function AdminUserDetail() {
  const { id = '' } = useParams();
  const { data, error, loading, reload } = useAsync(() => api.adminUser(id), [id], { live: true });
  const profile = data?.profile;

  return (
    <>
      <PageHeader title={data ? data.username : 'Utilisateur'}
        actions={<Link to="/mypanel" className="btn btn-ghost">Retour au panel</Link>} />
      {loading && <Spinner />}
      {error && <ErrorBox message={error} onRetry={reload} />}
      {data && (
        <div className="grid-2">
          <Card title="Profil">
            <div className="profile-summary">
              <Avatar photoUrl={profile?.photo_url ?? null} initials={profile?.initials ?? data.username.slice(0, 2).toUpperCase()} size={64} />
              <div>
                <strong>{profile?.display_name ?? data.username}</strong>
                <span>{[profile?.poste, profile?.localisation].filter(Boolean).join(' · ') || '—'}</span>
              </div>
            </div>
            {profile?.bio && <p className="muted">{profile.bio}</p>}
            <div className="share-actions admin-actions">
              <a href={data.profile_url} target="_blank" rel="noopener" className="btn btn-ghost btn-sm">
                <Icon name="external" size={14} /> Page publique
              </a>
              {profile?.cv_url && (
                <a href={profile.cv_url} target="_blank" rel="noopener" className="btn btn-ghost btn-sm">
                  <Icon name="file" size={14} /> CV
                </a>
              )}
            </div>
          </Card>
          <Card title="Compte">
            <dl className="details">
              <div><dt>Email</dt><dd>{data.email || '—'}</dd></div>
              <div><dt>Statut</dt><dd>{data.is_active ? 'Actif' : 'Désactivé'}{data.is_superuser && ' · Admin'}</dd></div>
              <div><dt>Inscription</dt><dd>{formatDateTime(data.date_joined)}</dd></div>
              <div><dt>Dernière connexion</dt><dd>{data.last_login ? formatDateTime(data.last_login) : 'Jamais'}</dd></div>
              <div><dt>Visites du profil</dt><dd>{data.visits}</dd></div>
              <div><dt>Visiteurs identifiés</dt><dd>{data.visitors}</dd></div>
            </dl>
          </Card>
        </div>
      )}
    </>
  );
}
