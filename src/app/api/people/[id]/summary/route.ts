import { NextResponse } from 'next/server';
import { db, ensureMigrated } from '@/lib/db';

export const dynamic = 'force-dynamic';

/** How much removing someone deletes, for the confirmation. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  ensureMigrated();
  const { id } = await params;
  if (!db.prepare('SELECT 1 FROM people WHERE id = ?').get(id)) {
    return NextResponse.json({ error: 'No such person' }, { status: 404 });
  }
  const count = (sql: string) => db.prepare(sql).pluck().get(id) as number;
  return NextResponse.json({
    items: count('SELECT COUNT(*) FROM items WHERE owner = ?'),
    outfits: count('SELECT COUNT(*) FROM outfits WHERE person = ?'),
  });
}
