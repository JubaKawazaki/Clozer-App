import { NextResponse } from 'next/server';
import { db, ensureMigrated, isPerson } from '@/lib/db';
import { saveWebp, ORIGINAL_MAX } from '@/lib/images';
import { getItem, visibleItems } from '@/lib/items-server';
import { enqueue, ensureProcessing } from '@/lib/processing';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_BYTES = 15 * 1024 * 1024;

export async function GET(request: Request) {
  ensureMigrated();
  const person = new URL(request.url).searchParams.get('person') ?? '';
  if (!isPerson(person)) return NextResponse.json({ error: 'person is required' }, { status: 400 });
  ensureProcessing();
  return NextResponse.json(visibleItems(person));
}

/** Upload one photo → new untagged item; the cutout is made in the background. */
export async function POST(request: Request) {
  ensureMigrated();
  const form = await request.formData().catch(() => null);
  const owner = String(form?.get('owner') ?? '');
  if (!isPerson(owner)) return NextResponse.json({ error: 'owner is required' }, { status: 400 });
  const file = form?.get('photo');
  if (!(file instanceof File)) return NextResponse.json({ error: 'No photo uploaded' }, { status: 400 });
  if (file.size > MAX_BYTES) return NextResponse.json({ error: 'Photo is too large' }, { status: 413 });

  const original = await saveWebp(Buffer.from(await file.arrayBuffer()), 'originals', {
    max: ORIGINAL_MAX,
    quality: 90,
  });
  const { lastInsertRowid } = db
    .prepare('INSERT INTO items (owner, original_path) VALUES (?, ?)')
    .run(owner, original);
  enqueue(Number(lastInsertRowid));
  return NextResponse.json(getItem(Number(lastInsertRowid), owner), { status: 201 });
}
