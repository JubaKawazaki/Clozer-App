'use client';

import { AnimatePresence } from 'framer-motion';
import { useSearchParams } from 'next/navigation';
import type { PersonId } from '@/lib/api';
import { useOverlayNav } from '@/lib/overlays';
import { Calendar } from './Calendar';
import { ItemDetail } from './ItemDetail';
import { OutfitDetail } from './OutfitDetail';

/**
 * Detail views open over any screen. An item can open on top of an outfit, an outfit on the
 * calendar; the URL says which are open (?calendar=2026-12&outfit=3&item=12).
 */
export function Overlays({ person }: { person: PersonId }) {
  const params = useSearchParams();
  const { close } = useOverlayNav();
  const item = Number(params.get('item')) || null;
  const outfit = Number(params.get('outfit')) || null;
  const month = params.get('calendar');
  return (
    <AnimatePresence>
      {month && <Calendar key={`calendar-${month}`} month={month} person={person} />}
      {outfit && <OutfitDetail key={`outfit-${outfit}`} id={outfit} person={person} />}
      {item && <ItemDetail key={`item-${item}`} id={item} person={person} onClose={() => close('item')} />}
    </AnimatePresence>
  );
}
