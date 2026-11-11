import { useEffect, useRef } from 'react';

import { api } from '../api';
import { Icon, type IconName } from '../components/Icon';
import { Card, EmptyState, ErrorBox, formatDateTime, PageHeader, Spinner } from '../components/ui';
import { useApp } from '../context';
import type { Notification } from '../types';
import { useAsync } from '../useAsync';

const ICONS: Record<Notification['type'], IconName> = { scan: 'eye', inscription: 'check', cv: 'file' };

export default function NotificationsPage() {
  const { setUnread } = useApp();
  const { data, error, loading, reload } = useAsync(api.notifications, [], { live: true });

  // Notifications seen on this page are marked as read, including those that
  // arrive while it is open. They stay highlighted until the next refresh.
  const marking = useRef(false);
  useEffect(() => {
    if (!data || marking.current || !data.results.some((n) => !n.lu)) return;
    marking.current = true;
    api.markNotificationsRead()
      .then(() => setUnread(0))
      .catch(() => undefined)
      .finally(() => { marking.current = false; });
  }, [data, setUnread]);

  return (
    <>
      <PageHeader title="Notifications" subtitle="Les dernières activités sur votre profil." />
      {loading && <Spinner />}
      {error && <ErrorBox message={error} onRetry={reload} />}
      {data && (
        <Card>
          {data.results.length === 0 ? (
            <EmptyState icon="bell" title="Aucune notification" text="Vous serez prévenu à chaque nouvelle visite." />
          ) : (
            <ul className="notifications">
              {data.results.map((n) => (
                <li key={n.id} className={n.lu ? '' : 'unread'}>
                  <span className="notif-icon"><Icon name={ICONS[n.type] ?? 'bell'} size={16} /></span>
                  <div>
                    <p>{n.message}</p>
                    <time>{formatDateTime(n.created_at)}</time>
                  </div>
                  {!n.lu && <span className="dot dot-new" aria-label="Non lue" />}
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}
    </>
  );
}
