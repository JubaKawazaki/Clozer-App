'use client';

import type { ReactNode } from 'react';
import type { PersonId } from '@/lib/api';
import { useRail } from '@/lib/device';
import { BottomBar, Rail, useTab } from './Nav';
import { ItemOverlay } from './ItemOverlay';

/** The app shell for one person: navigation on the bottom (phones) or the side (landscape tablet). */
export function Shell({ person, children }: { person: PersonId; children: ReactNode }) {
  const rail = useRail();
  const tab = useTab();
  return (
    <div className="flex h-full flex-col rail:flex-row">
      {rail && <Rail person={person} tab={tab} />}
      <main className="relative min-h-0 min-w-0 flex-1">{children}</main>
      {!rail && <BottomBar person={person} tab={tab} />}
      <ItemOverlay person={person} />
    </div>
  );
}
