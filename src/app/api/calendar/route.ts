import { NextResponse } from 'next/server';
import { today } from '@/lib/config';
import { db, ensureMigrated, isPerson } from '@/lib/db';
import { withTags, type ItemRow } from '@/lib/items-server';
import { findOutfitWithItems } from '@/lib/outfits-server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const isDate = (s: unknown): s is string => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);

/**
 * Days from `from` to `to`: what was worn (the saved outfit, when the pieces make one, and
 * the pieces themselves) and what's planned.
 */
export async function GET(request: Request) {
  ensureMigrated();
  const { searchParams } = new URL(request.url);
  const person = searchParams.get('person') ?? '';
  const from = searchParams.get('from');
  const to = searchParams.get('to');
  if (!isPerson(person)) return NextResponse.json({ error: 'person is required' }, { status: 400 });
  if (!isDate(from) || !isDate(to))
    return NextResponse.json({ error: 'from and to must be YYYY-MM-DD' }, { status: 400 });

  const rows = db
    .prepare(
      `SELECT i.*, w.worn_on, w.outfit_id AS worn_outfit FROM wear_log w JOIN items i ON i.id = w.item_id
       WHERE w.person = ? AND w.worn_on BETWEEN ? AND ? ORDER BY w.worn_on, w.id`,
    )
    .all(person, from, to) as (ItemRow & { worn_on: string; worn_outfit: number | null })[];
  const items = withTags(rows);
  const byDay = new Map<string, { outfitIds: (number | null)[]; items: typeof items }>();
  rows.forEach((r, i) => {
    const day = byDay.get(r.worn_on) ?? { outfitIds: [], items: [] };
    day.outfitIds.push(r.worn_outfit);
    day.items.push(items[i]);
    byDay.set(r.worn_on, day);
  });
  const worn = [...byDay].map(([date, d]) => {
    const logged = d.outfitIds.every((id) => id !== null && id === d.outfitIds[0]) ? d.outfitIds[0] : null;
    return {
      date,
      outfitId: logged ?? findOutfitWithItems(person, d.items.map((i) => i.id)) ?? null,
      items: d.items.map((i) => ({ ...i, slot: i.categories[0] ?? null })),
    };
  });

  const plans = db
    .prepare('SELECT date, outfit_id AS outfitId FROM outfit_plans WHERE person = ? AND date BETWEEN ? AND ? ORDER BY date')
    .all(person, from, to);
  return NextResponse.json({ today: today(), worn, plans });
}
