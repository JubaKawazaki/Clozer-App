import type { Category, WeatherTag } from './api';
import { db } from './db';

export const CATEGORIES: Category[] = ['headwear', 'outerwear', 'top', 'bottom', 'shoes'];
export const WEATHER_TAGS: WeatherTag[] = ['hot', 'warm', 'cool', 'cold', 'rainy', 'windy'];

export interface ItemRow {
  id: number;
  owner: string;
  shared: number;
  name: string | null;
  original_path: string;
  cutout_path: string | null;
  thumb_path: string | null;
  status: string;
  ai_status: 'processing' | 'ready' | 'failed' | null;
  ai_cutout_path: string | null;
  ai_thumb_path: string | null;
  ai_error: string | null;
  use_ai: number;
  dress: number;
  archived: number;
  created_at: string;
  last_worn?: string | null;
}

export interface Tags {
  categories: Category[];
  weather: WeatherTag[];
  styles: string[];
}

/** Tags for a set of items, each list in a stable order (categories head to toe, styles as listed). */
export function loadTags(ids: number[]): Map<number, Tags> {
  const out = new Map<number, Tags>(ids.map((id) => [id, { categories: [], weather: [], styles: [] }]));
  if (!ids.length) return out;
  const rows = db
    .prepare(
      `SELECT t.item_id, t.kind, t.value FROM item_tags t
       LEFT JOIN styles s ON t.kind = 'style' AND s.name = t.value
       WHERE t.item_id IN (SELECT value FROM json_each(?))
       ORDER BY s.position, t.value`,
    )
    .all(JSON.stringify(ids)) as { item_id: number; kind: string; value: string }[];
  for (const r of rows) {
    const t = out.get(r.item_id)!;
    if (r.kind === 'category') t.categories.push(r.value as Category);
    else if (r.kind === 'weather') t.weather.push(r.value as WeatherTag);
    else t.styles.push(r.value);
  }
  for (const t of out.values()) {
    t.categories.sort((a, b) => CATEGORIES.indexOf(a) - CATEGORIES.indexOf(b));
    t.weather.sort((a, b) => WEATHER_TAGS.indexOf(a) - WEATHER_TAGS.indexOf(b));
  }
  return out;
}

/** `cutout`/`thumb` are whichever version the piece shows, so the rest of the app needn't care. */
export const toItem = (r: ItemRow, tags: Tags) => {
  const useAi = !!r.use_ai && r.ai_status === 'ready';
  return {
    id: r.id,
    owner: r.owner,
    shared: !!r.shared,
    ...tags,
    name: r.name,
    original: r.original_path,
    cutout: useAi ? r.ai_cutout_path : r.cutout_path,
    thumb: useAi ? r.ai_thumb_path : r.thumb_path,
    status: r.status,
    ai: r.ai_status ? { status: r.ai_status, error: r.ai_error } : null,
    useAi,
    dress: !!r.dress,
    archived: !!r.archived,
    createdAt: r.created_at,
    lastWorn: r.last_worn ?? null,
  };
};

/** Rows → API items, with their tags. */
export function withTags(rows: ItemRow[]) {
  const tags = loadTags(rows.map((r) => r.id));
  return rows.map((r) => toItem(r, tags.get(r.id)!));
}

const LAST_WORN = `(SELECT MAX(worn_on) FROM wear_log w WHERE w.item_id = i.id AND w.person = @person) AS last_worn`;

/** Items visible to a person: their own plus anything the other person shared. */
export function visibleItems(person: string) {
  return withTags(
    db
      .prepare(
        `SELECT i.*, ${LAST_WORN} FROM items i
         WHERE (i.owner = @person OR i.shared = 1) AND i.archived = 0
         ORDER BY i.created_at DESC, i.id DESC`,
      )
      .all({ person }) as ItemRow[],
  );
}

export function getItem(id: number | string, person?: string) {
  const row = db.prepare(`SELECT i.*, ${LAST_WORN} FROM items i WHERE i.id = @id`).get({ id, person: person ?? '' }) as
    | ItemRow
    | undefined;
  return row && withTags([row])[0];
}

export const allStyles = () =>
  db.prepare('SELECT name FROM styles ORDER BY position, name').pluck().all() as string[];
