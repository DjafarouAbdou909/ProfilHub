import { Link, Outlet, useLocation } from 'react-router';

import { LogoMark } from './icons';
import './auth.css';
import { ModuleField } from '../../components/ModuleField';

function TopbarLink() {
  const { pathname } = useLocation();
  if (pathname.startsWith('/auth/login')) {
    return <p className="au-topbar-link">Pas encore de compte ?<Link to="/auth/inscription">S'inscrire</Link></p>;
  }
  if (pathname.startsWith('/auth/inscription')) {
    return <p className="au-topbar-link">Déjà un compte ?<Link to="/auth/login">Se connecter</Link></p>;
  }
  return <p className="au-topbar-link"><Link to="/auth/login">Retour à la connexion</Link></p>;
}

function BrandPanel() {
  return (
    <aside className="au-brand" aria-label="Présentation de ProfilHub">
      <ModuleField className="au-art" seed="ProfilHub" cols={30} rows={44} dir="right" density={0.6} />
      <Link className="au-logo" to="/" aria-label="ProfilHub, accueil">
        <LogoMark />
        ProfilHub
      </Link>

      <div className="au-copy">
        <span className="au-eyebrow">Votre carrière, centralisée</span>
        <h2>Un profil solide. <em>Toutes les opportunités</em> qui vont avec.</h2>
        <p>Construisez un profil professionnel crédible, partagez-le d'un scan et voyez qui s'y intéresse.</p>
      </div>

      <div className="au-preview" aria-hidden="true">
        <div className="au-card">
          <div className="au-card-head">
            <div className="au-avatar">AK</div>
            <div>
              <div className="au-card-name">Amara Koné</div>
              <div className="au-card-role">Data Analyst · Abidjan</div>
            </div>
          </div>
          <div className="au-meter">
            <div className="au-meter-row"><span>Complétude du profil</span><strong>92 %</strong></div>
            <div className="au-bar"><i /></div>
          </div>
          <div className="au-chips">
            <span className="au-chip">CV PDF</span>
            <span className="au-chip">QR code</span>
            <span className="au-chip">LinkedIn</span>
            <span className="au-chip">GitHub</span>
          </div>
        </div>
        <div className="au-float">
          <span className="au-float-icon">
            <svg viewBox="0 0 20 20" fill="none">
              <path d="M1.8 10S5 4.5 10 4.5 18.2 10 18.2 10 15 15.5 10 15.5 1.8 10 1.8 10Z" stroke="currentColor" strokeWidth={1.8} strokeLinejoin="round" />
              <circle cx="10" cy="10" r="2.6" stroke="currentColor" strokeWidth={1.8} />
            </svg>
          </span>
          <span>Nouvelle visite sur votre profil<small>via votre QR code</small></span>
        </div>
      </div>

      <div className="au-brand-foot">© {new Date().getFullYear()} ProfilHub</div>
    </aside>
  );
}

export default function AuthLayout() {
  return (
    <div className="au">
      <BrandPanel />
      <main className="au-side">
        <div className="au-topbar">
          <Link className="au-logo" to="/">ProfilHub</Link>
          <TopbarLink />
        </div>
        <section className="au-main">
          <Outlet />
        </section>
        <footer className="au-foot">
          <Link to="/">Accueil</Link>
        </footer>
      </main>
    </div>
  );
}
