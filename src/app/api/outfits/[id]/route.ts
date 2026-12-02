import { NextResponse } from 'next/server';
import { db, ensureMigrated } from '@/lib/db';
import { removeImage } from '@/lib/images';
import { findOutfitWithItems, getOutfit, setPieces, validPieces } from '@/lib/outfits-server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Ctx) {
  ensureMigrated();
  const { id } = await params;
  const outfit = getOutfit(id);
  if (!outfit) return NextResponse.json({ error: 'No such outfit' }, { status: 404 });
  return NextResponse.json(outfit);
}

/** Edit: replace an outfit's pieces (name, photo and wear history stay). */
export async function PUT(request: Request, { params }: Ctx) {
  ensureMigrated();
  const { id } = await params;
  const row = db.prepare('SELECT person FROM outfits WHERE id = ?').get(id) as { person: string } | undefined;
  if (!row) return NextResponse.json({ error: 'No such outfit' }, { status: 404 });
  const body = await request.json().catch(() => null);
  const unique = validPieces(row.person, body?.pieces);
  if (typeof unique === 'string') return NextResponse.json({ error: unique }, { status: 400 });
  const other = findOutfitWithItems(row.person, unique.map((p) => p.id));
  if (other && other !== Number(id))
    return NextResponse.json({ error: 'You already have an outfit with exactly these pieces' }, { status: 409 });
  db.transaction(() => setPieces(Number(id), unique))();
  return NextResponse.json(getOutfit(id));
}

export async function PATCH(request: Request, { params }: Ctx) {
  ensureMigrated();
  const { id } = await params;
  const body = await request.json().catch(() => null);
  const name = body?.name;
  const { changes } = db
    .prepare('UPDATE outfits SET name = ? WHERE id = ?')
    .run(typeof name === 'string' && name.trim() ? name.trim().slice(0, 80) : null, id);
  if (!changes) return NextResponse.json({ error: 'No such outfit' }, { status: 404 });
  return NextResponse.json(getOutfit(id));
}

export async function DELETE(_request: Request, { params }: Ctx) {
  ensureMigrated();
  const { id } = await params;
  const row = db.prepare('SELECT photo FROM outfits WHERE id = ?').get(id) as { photo: string | null } | undefined;
  if (!row) return NextResponse.json({ error: 'No such outfit' }, { status: 404 });
  db.prepare('DELETE FROM outfits WHERE id = ?').run(id);
  removeImage(row.photo);
  return new NextResponse(null, { status: 204 });
}
