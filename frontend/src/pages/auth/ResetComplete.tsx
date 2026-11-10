import { Link } from 'react-router';

import { Icon } from '../../components/Icon';

export default function ResetComplete() {
  return (
    <div className="auth-result">
      <span className="result-icon"><Icon name="check" size={22} /></span>
      <h1>Mot de passe modifié</h1>
      <p>Vous pouvez maintenant vous connecter avec votre nouveau mot de passe.</p>
      <Link to="/auth/login" className="btn btn-primary">Se connecter</Link>
    </div>
  );
}
