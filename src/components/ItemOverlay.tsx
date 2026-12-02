'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import type { PersonId } from '@/lib/api';
import { ItemDetail } from './ItemDetail';

/** The item detail overlay, opened by `?item=<id>` on any of a person's screens. */
export function ItemOverlay({ person }: { person: PersonId }) {
  const params = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const raw = params.get('item');
  const id = raw ? Number(raw) : NaN;
  if (!Number.isInteger(id)) return null;
  return <ItemDetail id={id} person={person} onClose={() => router.replace(pathname)} />;
}
