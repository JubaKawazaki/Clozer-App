import { NextResponse } from 'next/server';
import sharp from 'sharp';
import { db, ensureMigrated } from '@/lib/db';
import { removeImage, saveWebp } from '@/lib/images';

export const dynamic = 'force-dynamic';

const MAX_BYTES = 15 * 1024 * 1024;

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  ensureMigrated();
  const { id } = await params;
  const person = db.prepare('SELECT photo FROM people WHERE id = ?').get(id) as
    | { photo: string | null }
    | undefined;
  if (!person) return NextResponse.json({ error: 'No such person' }, { status: 404 });

  const form = await request.formData().catch(() => null);
  const file = form?.get('photo');
  if (!(file instanceof File)) return NextResponse.json({ error: 'No photo uploaded' }, { status: 400 });
  if (file.size > MAX_BYTES) return NextResponse.json({ error: 'Photo is too large' }, { status: 413 });

  // Square-crop around the most interesting region (usually the face).
  const photo = await saveWebp(
    sharp(Buffer.from(await file.arrayBuffer())).rotate().resize(480, 480, {
      fit: 'cover',
      position: 'attention',
    }),
    'people',
  );
  db.prepare('UPDATE people SET photo = ? WHERE id = ?').run(photo, id);
  removeImage(person.photo);
  const people = db.prepare('SELECT id, name, photo FROM people ORDER BY created_at, rowid').all();
  return NextResponse.json(people);
}
