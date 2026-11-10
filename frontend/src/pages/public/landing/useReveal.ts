import { useEffect, type RefObject } from 'react';

/** Add `is-in` to reveal targets inside `root` once they scroll into view. */
export function useReveal(root: RefObject<HTMLElement | null>, selector = '.lp-rv, .lp-card') {
  useEffect(() => {
    const items = root.current ? [...root.current.querySelectorAll<HTMLElement>(selector)] : [];
    if (!('IntersectionObserver' in window)) {
      items.forEach((el) => el.classList.add('is-in'));
      return;
    }
    const observer = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in');
            observer.unobserve(entry.target);
          }
        }),
      { threshold: 0.15, rootMargin: '0px 0px -40px 0px' },
    );
    items.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [root, selector]);
}
