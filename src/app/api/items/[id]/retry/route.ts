import { NextResponse } from 'next/server';
import { db, ensureMigrated } from '@/lib/db';
import { getItem } from '@/lib/items-server';
import { enqueue } from '@/lib/processing';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Try background removal again (e.g. after rembg was down). */
export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  ensureMigrated();
  const { id } = await params;
  const { changes } = db
    .prepare("UPDATE items SET status = 'processing' WHERE id = ? AND status = 'failed'")
    .run(id);
  if (!changes) return NextResponse.json({ error: 'Item is not in a failed state' }, { status: 409 });
  enqueue(Number(id));
  return NextResponse.json(getItem(id));
}
