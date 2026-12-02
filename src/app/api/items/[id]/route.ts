import { NextResponse } from 'next/server';
import { db, ensureMigrated } from '@/lib/db';
import { removeImage } from '@/lib/images';
import { CATEGORIES, allStyles, getItem, WEATHER_TAGS, type ItemRow } from '@/lib/items-server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ id: string }> };

export async function GET(request: Request, { params }: Ctx) {
  ensureMigrated();
  const { id } = await params;
  const person = new URL(request.url).searchParams.get('person') ?? undefined;
  const item = getItem(id, person);
  if (!item) return NextResponse.json({ error: 'No such item' }, { status: 404 });
  return NextResponse.json(item);
}

/** Validate a tag list from the client: an array of allowed, distinct values. */
function tagList(value: unknown, allowed: readonly string[] | null, label: string): string[] | string {
  if (!Array.isArray(value) || !value.every((v) => typeof v === 'string'))
    return `${label} must be a list`;
  const list = [...new Set(value.map((v) => v.trim()).filter(Boolean))];
  const bad = allowed && list.find((v) => !allowed.includes(v));
  return bad ? `Unknown ${label.toLowerCase()}: ${bad}` : list;
}

export async function PATCH(request: Request, { params }: Ctx) {
  ensureMigrated();
  const { id: rawId } = await params;
  const id = Number(rawId);
  const body = await request.json().catch(() => null);
  const { categories, weather, styles, name, shared, archived, useAi, dress } = body ?? {};
  if (!db.prepare('SELECT 1 FROM items WHERE id = ?').get(id))
    return NextResponse.json({ error: 'No such item' }, { status: 404 });

  const tagSets: [string, string[]][] = [];
  for (const [kind, value, allowed, label] of [
    ['category', categories, CATEGORIES, 'Category'],
    ['weather', weather, WEATHER_TAGS, 'Weather'],
    ['style', styles, null, 'Style'],
  ] as const) {
    if (value === undefined) continue;
    const list = tagList(value, kind === 'style' ? allStyles() : allowed, label);
    if (typeof list === 'string') return NextResponse.json({ error: list }, { status: 400 });
    tagSets.push([kind, list]);
  }

  const sets: string[] = [];
  const vals: unknown[] = [];
  if (name !== undefined) {
    sets.push('name = ?');
    vals.push(typeof name === 'string' && name.trim() ? name.trim().slice(0, 80) : null);
  }
  if (shared !== undefined) {
    sets.push('shared = ?');
    vals.push(shared ? 1 : 0);
  }
  if (archived !== undefined) {
    sets.push('archived = ?');
    vals.push(archived ? 1 : 0);
  }
  if (useAi !== undefined) {
    sets.push('use_ai = ?');
    vals.push(useAi ? 1 : 0);
  }
  if (dress !== undefined) {
    sets.push('dress = ?');
    vals.push(dress ? 1 : 0);
  }
  if (!sets.length && !tagSets.length) return NextResponse.json({ error: 'Nothing to change' }, { status: 400 });

  db.transaction(() => {
    if (sets.length) db.prepare(`UPDATE items SET ${sets.join(', ')} WHERE id = ?`).run(...vals, id);
    const del = db.prepare('DELETE FROM item_tags WHERE item_id = ? AND kind = ?');
    const add = db.prepare('INSERT INTO item_tags (item_id, kind, value) VALUES (?, ?, ?)');
    for (const [kind, list] of tagSets) {
      del.run(id, kind);
      for (const v of list) add.run(id, kind, v);
    }
  })();
  const person = new URL(request.url).searchParams.get('person') ?? undefined;
  return NextResponse.json(getItem(id, person));
}

/**
 * Delete a piece for good. It leaves any saved outfits; an outfit left with no pieces at all
 * goes too (with its photo).
 */
export async function DELETE(_request: Request, { params }: Ctx) {
  ensureMigrated();
  const { id } = await params;
  const row = db.prepare('SELECT * FROM items WHERE id = ?').get(id) as ItemRow | undefined;
  if (!row) return NextResponse.json({ error: 'No such item' }, { status: 404 });

  const emptied = db.transaction(() => {
    const outfitIds = db.prepare('SELECT outfit_id FROM outfit_items WHERE item_id = ?').pluck().all(row.id) as number[];
    db.prepare('DELETE FROM items WHERE id = ?').run(row.id);
    const empty = db
      .prepare(
        `SELECT id, photo FROM outfits WHERE id IN (SELECT value FROM json_each(?))
         AND NOT EXISTS (SELECT 1 FROM outfit_items WHERE outfit_id = outfits.id)`,
      )
      .all(JSON.stringify(outfitIds)) as { id: number; photo: string | null }[];
    db.prepare('DELETE FROM outfits WHERE id IN (SELECT value FROM json_each(?))').run(
      JSON.stringify(empty.map((o) => o.id)),
    );
    return empty;
  })();
  emptied.forEach((o) => removeImage(o.photo));
  [row.original_path, row.cutout_path, row.thumb_path, row.ai_cutout_path, row.ai_thumb_path].forEach(removeImage);
  return new NextResponse(null, { status: 204 });
}
