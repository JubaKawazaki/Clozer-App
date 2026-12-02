import { NextResponse } from 'next/server';
import { db, ensureMigrated } from '@/lib/db';

export const dynamic = 'force-dynamic';

const list = () => db.prepare('SELECT id, name, photo FROM people ORDER BY created_at, rowid').all();

const MAX_NAME = 40;

/** A trimmed display name, or an error message. */
function validName(raw: unknown): string | { error: string } {
  const name = typeof raw === 'string' ? raw.trim().replace(/\s+/g, ' ') : '';
  if (!name) return { error: 'A name is required' };
  if (name.length > MAX_NAME) return { error: `Keep the name under ${MAX_NAME} characters` };
  return name;
}

/**
 * The URL id for a new person: their name as a slug ("Sam Lee" → "sam-lee"), numbered if
 * taken. The id is the first part of every app URL, so it must not clash with what the
 * server serves at the top level.
 */
const RESERVED = new Set(['api', 'images', 'assets']);
function newId(name: string): string {
  const base =
    name
      .normalize('NFKD')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 24) || 'person';
  const taken = (id: string) => RESERVED.has(id) || !!db.prepare('SELECT 1 FROM people WHERE id = ?').get(id);
  let id = base;
  for (let n = 2; taken(id); n++) id = `${base}-${n}`;
  return id;
}

export async function GET() {
  ensureMigrated();
  return NextResponse.json(list());
}

export async function POST(request: Request) {
  ensureMigrated();
  const body = await request.json().catch(() => null);
  const name = validName(body?.name);
  if (typeof name !== 'string') return NextResponse.json(name, { status: 400 });
  const id = newId(name);
  db.prepare('INSERT INTO people (id, name) VALUES (?, ?)').run(id, name);
  return NextResponse.json({ id, people: list() }, { status: 201 });
}
