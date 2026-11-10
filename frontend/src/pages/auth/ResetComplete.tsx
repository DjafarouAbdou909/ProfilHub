import { Link } from 'react-router';

import { CheckIcon } from './icons';

export default function ResetComplete() {
  return (
    <>
      <span className="au-result-icon"><CheckIcon /></span>
      <h1>Mot de passe modifié</h1>
      <p className="au-lede">Vous pouvez maintenant vous connecter avec votre nouveau mot de passe.</p>
      <Link to="/auth/login" className="au-btn">Se connecter</Link>
    </>
  );
}
