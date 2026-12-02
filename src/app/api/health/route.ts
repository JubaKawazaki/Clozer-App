import { NextResponse } from 'next/server';
import { db, ensureMigrated } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  ensureMigrated();
  const rembg = await fetch(`${process.env.REMBG_URL ?? 'http://localhost:7000'}/api`, {
    signal: AbortSignal.timeout(2000),
  }).then(
    () => 'up',
    () => 'down',
  );
  return NextResponse.json({ ok: !!db.prepare('SELECT 1').get(), rembg });
}
