import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';
import { Shell } from '@/components/Shell';
import { ensureMigrated, isPerson } from '@/lib/db';

export default async function PersonLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ person: string }>;
}) {
  ensureMigrated();
  const { person } = await params;
  // A link to someone who's been removed (or never existed) goes back to the picker.
  if (!isPerson(person)) redirect('/');
  return <Shell person={person}>{children}</Shell>;
}
