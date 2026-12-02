import { NextResponse } from 'next/server';
import { ensureMigrated, isPerson } from '@/lib/db';
import { outfitsWithItem } from '@/lib/outfits-server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** This person's saved outfits that include an item. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  ensureMigrated();
  const { id } = await params;
  const person = new URL(request.url).searchParams.get('person') ?? '';
  if (!isPerson(person)) return NextResponse.json({ error: 'person is required' }, { status: 400 });
  return NextResponse.json(outfitsWithItem(person, id));
}
