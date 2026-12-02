'use client';

import { CalendarDays } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { outfitsKey, type Outfit, type PersonId } from '@/lib/api';
import { localToday } from '@/lib/dates';
import { useOverlayNav } from '@/lib/overlays';
import { useQuery } from '@/lib/query';
import { Empty, PrimaryButton } from './Empty';
import { OutfitTile } from './OutfitTile';
import { ScreenHeader } from './ScreenHeader';

/** What was worn each day, and outfits planned ahead. */
function CalendarButton() {
  const { open } = useOverlayNav();
  return (
    <button
      onClick={() => open('calendar', localToday().slice(0, 7))}
      className="flex min-h-tap items-center gap-1.5 rounded-full bg-stage px-4 text-label font-medium active:opacity-80"
    >
      <CalendarDays size={18} /> Calendar
    </button>
  );
}

/** Saved outfits, photo-first. */
export function Outfits({ person }: { person: PersonId }) {
  const { data: outfits, loading } = useQuery<Outfit[]>(outfitsKey(person));
  const { open } = useOverlayNav();
  const router = useRouter();
  if (loading) return null;

  if (!outfits?.length) {
    return (
      <div className="flex h-full flex-col">
        <ScreenHeader title="Outfits">
          <CalendarButton />
        </ScreenHeader>
        <Empty
          title="Save your first outfit"
          body="Put one together in Build, then tap Save outfit. Add a photo of you wearing it if you like."
          action={<PrimaryButton onClick={() => router.push(`/${person}/build`)}>Go to Build</PrimaryButton>}
        />
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col">
      <ScreenHeader title="Outfits">
        <span className="text-label text-muted tabular-nums">{outfits.length}</span>
        <CalendarButton />
      </ScreenHeader>
      <div className="min-h-0 flex-1 overflow-y-auto px-4 pt-2 pb-[calc(2rem+var(--music-space,0px))] rail:px-7">
        <div className="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-[repeat(auto-fill,minmax(11rem,1fr))] sm:gap-x-4">
          {outfits.map((o) => (
            <OutfitTile key={o.id} outfit={o} onOpen={() => open('outfit', o.id)} />
          ))}
        </div>
      </div>
    </div>
  );
}
