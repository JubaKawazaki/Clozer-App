import { NextResponse } from 'next/server';
import { today } from '@/lib/config';
import { db, ensureMigrated, isPerson } from '@/lib/db';
import { withTags, type ItemRow } from '@/lib/items-server';
import { rules } from '@/lib/rules';
import { suggest } from '@/lib/suggest';
import { getWeather, type Weather } from '@/lib/weather';
import type { Category } from '@/lib/api';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** The outfit planned for a person on a day, if any. */
const plannedOutfit = (person: string, date: string) =>
  db.prepare('SELECT outfit_id FROM outfit_plans WHERE person = ? AND date = ?').pluck().get(person, date) as
    | number
    | undefined;

/** Today's pick: the planned outfit, else the rules' suggestion. Deterministic per person + day. */
export async function GET(request: Request) {
  ensureMigrated();
  const person = new URL(request.url).searchParams.get('person') ?? '';
  if (!isPerson(person)) return NextResponse.json({ error: 'person is required' }, { status: 400 });
  const date = today();

  // Without weather, fall back to "cool, dry".
  const weather: Weather | null = await getWeather().catch(() => null);

  const items = withTags(
    db
      .prepare(
        `SELECT i.*, (SELECT MAX(worn_on) FROM wear_log w
                      WHERE w.item_id = i.id AND w.person = @person AND w.worn_on < @date) AS last_worn
         FROM items i WHERE (i.owner = @person OR i.shared = 1) AND i.archived = 0`,
      )
      .all({ person, date }) as ItemRow[],
  )
    .filter((i) => i.categories.length)
    .map((i) => ({
      id: i.id,
      categories: i.categories,
      weather: i.weather,
      lastWorn: i.lastWorn,
      dress: i.dress,
      styles: i.styles,
    }));

  const outfits = new Map<number, { id: number; slot: Category }[]>();
  for (const r of db
    .prepare(
      `SELECT oi.outfit_id, oi.item_id, oi.slot FROM outfit_items oi JOIN outfits o ON o.id = oi.outfit_id
       WHERE o.person = ? AND oi.slot IS NOT NULL ORDER BY oi.outfit_id, oi.position`,
    )
    .all(person) as { outfit_id: number; item_id: number; slot: Category }[]) {
    if (!outfits.has(r.outfit_id)) outfits.set(r.outfit_id, []);
    outfits.get(r.outfit_id)!.push({ id: r.item_id, slot: r.slot });
  }

  // An outfit planned on the calendar for today beats the rules.
  const planned = plannedOutfit(person, date);
  const plan = planned !== undefined ? outfits.get(planned) : undefined;
  if (plan) {
    const selected = { headwear: [], outerwear: [], top: [], bottom: [], shoes: [] } as Record<Category, number[]>;
    for (const p of plan) selected[p.slot].push(p.id);
    return NextResponse.json({
      date,
      source: 'outfit',
      outfitId: planned,
      planned: true,
      selected,
      showOuterwear: selected.outerwear.length > 0,
      weather,
    });
  }

  return NextResponse.json({
    ...suggest({
      person,
      date,
      conditions: weather?.conditions ?? ['cool'],
      needsOuterwear: weather?.needsOuterwear ?? false,
      items,
      outfits: [...outfits].map(([id, pieces]) => ({ id, pieces })),
      useWeather: rules.useWeather,
    }),
    weather,
  });
}
