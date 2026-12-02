import { NextResponse } from 'next/server';
import { db, ensureMigrated } from '@/lib/db';
import { ORIGINAL_MAX, removeImage, saveWebp } from '@/lib/images';
import { getItem, type ItemRow } from '@/lib/items-server';
import { enqueue } from '@/lib/processing';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_BYTES = 15 * 1024 * 1024;

/** Retake: a new photo for an existing piece. Tags and outfits stay; the cutout is redone. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  ensureMigrated();
  const { id: rawId } = await params;
  const id = Number(rawId);
  const row = db.prepare('SELECT * FROM items WHERE id = ?').get(id) as ItemRow | undefined;
  if (!row) return NextResponse.json({ error: 'No such item' }, { status: 404 });

  const form = await request.formData().catch(() => null);
  const file = form?.get('photo');
  if (!(file instanceof File)) return NextResponse.json({ error: 'No photo uploaded' }, { status: 400 });
  if (file.size > MAX_BYTES) return NextResponse.json({ error: 'Photo is too large' }, { status: 413 });

  const original = await saveWebp(Buffer.from(await file.arrayBuffer()), 'originals', {
    max: ORIGINAL_MAX,
    quality: 90,
  });
  db.prepare(
    `UPDATE items SET original_path = ?, cutout_path = NULL, thumb_path = NULL, status = 'processing',
       ai_status = NULL, ai_cutout_path = NULL, ai_thumb_path = NULL, ai_error = NULL, use_ai = 0 WHERE id = ?`,
  ).run(original, id);
  // The AI version was of the old photo, so it goes too.
  [row.original_path, row.cutout_path, row.thumb_path, row.ai_cutout_path, row.ai_thumb_path].forEach(removeImage);
  enqueue(id);
  const person = new URL(request.url).searchParams.get('person') ?? undefined;
  return NextResponse.json(getItem(id, person));
}
