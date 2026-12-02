import { NextResponse } from 'next/server';
import { today } from '@/lib/config';
import { db, ensureMigrated, isPerson } from '@/lib/db';
import { findOutfitWithItems } from '@/lib/outfits-server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const isDate = (s: unknown): s is string => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);

function parse(body: Record<string, unknown> | undefined) {
  const { person, itemIds, date } = body ?? {};
  if (!isPerson(person)) return { error: 'person is required' };
  if (!Array.isArray(itemIds) || !itemIds.length || !itemIds.every(Number.isInteger))
    return { error: 'itemIds must be a non-empty list' };
  return { person, itemIds: itemIds as number[], date: isDate(date) ? date : today() };
}

/** Log a combination as worn (today by default). Re-logging the same item on the same day is a no-op. */
export async function POST(request: Request) {
  ensureMigrated();
  const p = parse(await request.json().catch(() => null));
  if ('error' in p) return NextResponse.json({ error: p.error }, { status: 400 });
  const outfitId = findOutfitWithItems(p.person, p.itemIds) ?? null;
  const insert = db.prepare(
    `INSERT INTO wear_log (person, item_id, outfit_id, worn_on) VALUES (?, ?, ?, ?)
     ON CONFLICT (person, item_id, worn_on) DO UPDATE SET outfit_id = COALESCE(excluded.outfit_id, outfit_id)`,
  );
  db.transaction(() => p.itemIds.forEach((id) => insert.run(p.person, id, outfitId, p.date)))();
  return NextResponse.json({ date: p.date, outfitId, count: p.itemIds.length });
}

/** Undo a wear log for these items on a day. */
export async function DELETE(request: Request) {
  ensureMigrated();
  const p = parse(await request.json().catch(() => null));
  if ('error' in p) return NextResponse.json({ error: p.error }, { status: 400 });
  const del = db.prepare('DELETE FROM wear_log WHERE person = ? AND item_id = ? AND worn_on = ?');
  let removed = 0;
  db.transaction(() => p.itemIds.forEach((id) => (removed += del.run(p.person, id, p.date).changes)))();
  return NextResponse.json({ removed });
}

/** Item ids this person has logged for a day (today by default). */
export async function GET(request: Request) {
  ensureMigrated();
  const url = new URL(request.url);
  const person = url.searchParams.get('person') ?? '';
  if (!isPerson(person)) return NextResponse.json({ error: 'person is required' }, { status: 400 });
  const raw = url.searchParams.get('date');
  const date = isDate(raw) ? raw : today();
  const itemIds = db
    .prepare('SELECT item_id FROM wear_log WHERE person = ? AND worn_on = ?')
    .pluck()
    .all(person, date);
  return NextResponse.json({ date, itemIds });
}
