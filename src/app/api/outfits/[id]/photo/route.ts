import { NextResponse } from 'next/server';
import { db, ensureMigrated } from '@/lib/db';
import { removeImage, saveWebp } from '@/lib/images';
import { getOutfit } from '@/lib/outfits-server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_BYTES = 15 * 1024 * 1024;

/** A photo of the person wearing it. Same upload path as items, without background removal. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  ensureMigrated();
  const { id } = await params;
  const row = db.prepare('SELECT photo FROM outfits WHERE id = ?').get(id) as { photo: string | null } | undefined;
  if (!row) return NextResponse.json({ error: 'No such outfit' }, { status: 404 });

  const form = await request.formData().catch(() => null);
  const file = form?.get('photo');
  if (!(file instanceof File)) return NextResponse.json({ error: 'No photo uploaded' }, { status: 400 });
  if (file.size > MAX_BYTES) return NextResponse.json({ error: 'Photo is too large' }, { status: 413 });

  const photo = await saveWebp(Buffer.from(await file.arrayBuffer()), 'outfits', { max: 1200, quality: 85 });
  db.prepare('UPDATE outfits SET photo = ? WHERE id = ?').run(photo, id);
  removeImage(row.photo);
  return NextResponse.json(getOutfit(id));
}
