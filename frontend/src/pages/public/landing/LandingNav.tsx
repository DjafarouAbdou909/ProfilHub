import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';

import { Arrow, LogoMark } from './icons';

export const SECTIONS = [
  { id: 'probleme', label: 'Pourquoi' },
  { id: 'comment', label: 'Comment ça marche' },
  { id: 'fonctionnalites', label: 'Fonctionnalités' },
  { id: 'faq', label: 'FAQ' },
];

export function LandingNav() {
  const [scrolled, setScrolled] = useState(false);
  const [active, setActive] = useState<string | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [pill, setPill] = useState({ left: 0, width: 0, visible: false });
  const links = useRef(new Map<string, HTMLAnchorElement>());
  const burger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 8);
      if (window.scrollY < 200) setActive(null);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const spy = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: '-40% 0px -55% 0px' },
    );
    SECTIONS.forEach(({ id }) => {
      const section = document.getElementById(id);
      if (section) spy.observe(section);
    });
    return () => spy.disconnect();
  }, []);

  const placePill = useCallback(() => {
    const target = links.current.get(hovered ?? active ?? '');
    setPill(target ? { left: target.offsetLeft, width: target.offsetWidth, visible: true } : (p) => ({ ...p, visible: false }));
  }, [hovered, active]);

  useEffect(() => {
    placePill();
    window.addEventListener('resize', placePill);
    return () => window.removeEventListener('resize', placePill);
  }, [placePill]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        burger.current?.focus();
      }
    };
    const desktop = window.matchMedia('(min-width: 981px)');
    const onResize = () => desktop.matches && setMenuOpen(false);
    document.addEventListener('keydown', onKey);
    desktop.addEventListener('change', onResize);
    return () => {
      document.removeEventListener('keydown', onKey);
      desktop.removeEventListener('change', onResize);
    };
  }, [menuOpen]);

  return (
    <header className={`lp-nav${scrolled ? ' is-scrolled' : ''}`}>
      <div className="lp-wrap lp-nav-in">
        <Link className="lp-logo" to="/" aria-label="ProfilHub, accueil"><LogoMark />ProfilHub</Link>
        <nav className="lp-links" aria-label="Navigation principale" onMouseLeave={() => setHovered(null)}>
          <span
            className="lp-pill"
            aria-hidden="true"
            style={{ width: pill.width, transform: `translateX(${pill.left}px)`, opacity: pill.visible ? 1 : 0 }}
          />
          {SECTIONS.map(({ id, label }) => (
            <a
              key={id}
              href={`#${id}`}
              ref={(el) => { if (el) links.current.set(id, el); }}
              className={active === id ? 'is-active' : undefined}
              onMouseEnter={() => setHovered(id)}
              onFocus={() => setHovered(id)}
              onBlur={() => setHovered(null)}
            >
              {label}
            </a>
          ))}
        </nav>
        <div className="lp-nav-cta">
          <Link className="lp-nav-plain" to="/auth/login">Connexion</Link>
          <Link className="lp-btn lp-btn-primary" to="/auth/inscription">S'inscrire <Arrow /></Link>
        </div>
        <button
          ref={burger}
          type="button"
          className="lp-burger"
          aria-label={menuOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
          aria-expanded={menuOpen}
          aria-controls="lp-menu"
          onClick={() => setMenuOpen(!menuOpen)}
        >
          <span />
        </button>
      </div>
      <div className={`lp-menu${menuOpen ? ' is-open' : ''}`} id="lp-menu">
        {SECTIONS.map(({ id, label }) => (
          <a key={id} className="lp-m-link" href={`#${id}`} onClick={() => setMenuOpen(false)}>{label}<Arrow /></a>
        ))}
        <div className="lp-m-cta">
          <Link className="lp-btn lp-btn-primary" to="/auth/inscription">S'inscrire</Link>
          <Link className="lp-btn lp-btn-ghost" to="/auth/login">Connexion</Link>
        </div>
      </div>
    </header>
  );
}
