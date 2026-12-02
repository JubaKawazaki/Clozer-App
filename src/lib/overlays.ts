'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback } from 'react';

export type OverlayKey = 'item' | 'outfit' | 'calendar';

/** Stacking order, bottom to top. Closing a key also closes the ones above it. */
const ORDER: OverlayKey[] = ['calendar', 'outfit', 'item'];

/**
 * Detail views live in the URL (?calendar=2026-12&outfit=3&item=12), so the back button and
 * links work. Opening pushes an entry; closing rewrites the current one without the overlay.
 */
export function useOverlayNav() {
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams();

  const go = useCallback(
    (params: URLSearchParams, replace = false) => {
      const qs = params.toString();
      const url = `${pathname}${qs ? `?${qs}` : ''}`;
      if (replace) router.replace(url, { scroll: false });
      else router.push(url, { scroll: false });
    },
    [router, pathname],
  );

  /** Open `key` with `id`. `drop` closes another overlay in the same step (e.g. item → outfit). */
  const open = useCallback(
    (key: OverlayKey, id: number | string, drop?: OverlayKey) => {
      const params = new URLSearchParams(search.toString());
      if (drop) params.delete(drop);
      params.set(key, String(id));
      go(params);
    },
    [search, go],
  );

  const close = useCallback(
    (key: OverlayKey) => {
      const params = new URLSearchParams(search.toString());
      for (const k of ORDER.slice(ORDER.indexOf(key))) params.delete(k);
      go(params, true);
    },
    [search, go],
  );

  /** Set or clear one query param (the calendar's month). */
  const setParam = useCallback(
    (key: string, value: string | number | null, opts: { replace?: boolean } = {}) => {
      const params = new URLSearchParams(search.toString());
      if (value === null) params.delete(key);
      else params.set(key, String(value));
      go(params, opts.replace);
    },
    [search, go],
  );

  return { open, close, setParam };
}
