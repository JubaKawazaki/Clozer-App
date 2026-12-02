import { NextResponse } from 'next/server';
import { db, ensureMigrated } from '@/lib/db';
import { allStyles } from '@/lib/items-server';

export const dynamic = 'force-dynamic';

export async function GET() {
  ensureMigrated();
  return NextResponse.json(allStyles());
}

export async function POST(request: Request) {
  ensureMigrated();
  const body = await request.json().catch(() => null);
  const name = typeof body?.name === 'string' ? body.name.trim().replace(/\s+/g, ' ') : '';
  if (!name || name.length > 24) return NextResponse.json({ error: 'A style needs a short name' }, { status: 400 });
  // Sentence case, so "work" and "Work" don't both appear.
  const pretty = name[0].toUpperCase() + name.slice(1);
  db.prepare(
    'INSERT OR IGNORE INTO styles (name, position) VALUES (?, (SELECT COALESCE(MAX(position), 0) + 1 FROM styles))',
  ).run(pretty);
  return NextResponse.json(allStyles());
}
