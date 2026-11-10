import { Link } from 'react-router';

import { EmptyState } from '../components/ui';

export default function NotFound() {
  return (
    <>
      <EmptyState icon="alert" title="Page introuvable" text="Cette page n'existe pas ou a été déplacée." />
      <p className="center"><Link to="/app" className="btn btn-primary">Retour au tableau de bord</Link></p>
    </>
  );
}
