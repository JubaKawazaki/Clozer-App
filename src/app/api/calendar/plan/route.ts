import { NextResponse } from 'next/server';
import { db, ensureMigrated, isPerson } from '@/lib/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const isDate = (s: unknown): s is string => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);

/** Plan an outfit for a day (replacing any plan already there). */
export async function PUT(request: Request) {
  ensureMigrated();
  const { person, date, outfitId } = (await request.json().catch(() => null)) ?? {};
  if (!isPerson(person)) return NextResponse.json({ error: 'person is required' }, { status: 400 });
  if (!isDate(date)) return NextResponse.json({ error: 'date must be YYYY-MM-DD' }, { status: 400 });
  const owner = db.prepare('SELECT person FROM outfits WHERE id = ?').pluck().get(outfitId) as string | undefined;
  if (owner !== person)
    return NextResponse.json({ error: `That isn't one of ${person}'s outfits` }, { status: 400 });
  db.prepare(
    `INSERT INTO outfit_plans (person, date, outfit_id) VALUES (?, ?, ?)
     ON CONFLICT (person, date) DO UPDATE SET outfit_id = excluded.outfit_id`,
  ).run(person, date, outfitId);
  return NextResponse.json({ date, outfitId });
}

export async function DELETE(request: Request) {
  ensureMigrated();
  const { person, date } = (await request.json().catch(() => null)) ?? {};
  if (!isPerson(person) || !isDate(date))
    return NextResponse.json({ error: 'person and date are required' }, { status: 400 });
  const { changes } = db.prepare('DELETE FROM outfit_plans WHERE person = ? AND date = ?').run(person, date);
  return NextResponse.json({ removed: changes });
}
