import { useSyncExternalStore } from 'react';

const queries = new Map<string, MediaQueryList>();

const query = (q: string) => {
  if (typeof window === 'undefined') return null;
  let m = queries.get(q);
  if (!m) queries.set(q, (m = window.matchMedia(q)));
  return m;
};

const useMedia = (q: string, fallback = false) =>
  useSyncExternalStore(
    (cb) => {
      const m = query(q);
      if (!m) return () => {};
      m.addEventListener('change', cb);
      return () => m.removeEventListener('change', cb);
    },
    () => query(q)?.matches ?? fallback,
    () => fallback,
  );

/** The closet tablet (or any big screen) vs. a phone. Phones are short in one dimension. */
export const isLargeScreen = () => query('(min-width: 600px) and (min-height: 600px)')?.matches ?? false;
export const useLargeScreen = () => useMedia('(min-width: 600px) and (min-height: 600px)');

/** Tablet in landscape: navigation moves to a side rail to give Build its height back. */
export const useRail = () => useMedia('(orientation: landscape) and (min-height: 600px)');

/** Skip long animations for people who asked the system to reduce motion. */
export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
