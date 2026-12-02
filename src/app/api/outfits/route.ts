import { NextResponse } from 'next/server';
import { db, ensureMigrated, isPerson } from '@/lib/db';
import { findOutfitWithItems, getOutfit, loadOutfits, setPieces, validPieces } from '@/lib/outfits-server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  ensureMigrated();
  const person = new URL(request.url).searchParams.get('person') ?? '';
  if (!isPerson(person)) return NextResponse.json({ error: 'person is required' }, { status: 400 });
  return NextResponse.json(loadOutfits('o.person = @person', { person }));
}

/**
 * Save a combination: `pieces` = [{ id, slot }] in layer order (slot = the Build row).
 * Saving the same set of items twice returns the existing outfit.
 */
export async function POST(request: Request) {
  ensureMigrated();
  const body = await request.json().catch(() => null);
  const { person, pieces, name } = body ?? {};
  if (!isPerson(person)) return NextResponse.json({ error: 'person is required' }, { status: 400 });
  const unique = validPieces(person, pieces);
  if (typeof unique === 'string') return NextResponse.json({ error: unique }, { status: 400 });

  const existing = findOutfitWithItems(person, unique.map((p) => p.id));
  if (existing) return NextResponse.json({ ...getOutfit(existing), existing: true });

  const id = db.transaction(() => {
    const { lastInsertRowid } = db
      .prepare('INSERT INTO outfits (person, name) VALUES (?, ?)')
      .run(person, typeof name === 'string' && name.trim() ? name.trim().slice(0, 80) : null);
    setPieces(lastInsertRowid, unique);
    return Number(lastInsertRowid);
  })();
  return NextResponse.json({ ...getOutfit(id), existing: false }, { status: 201 });
}
