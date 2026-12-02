import { NextResponse } from 'next/server';
import { ensureMigrated } from '@/lib/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Saved outfits that contain this piece. The outfit screens land in step 5; until then the
 * item detail just shows none rather than hiding the section's query.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  ensureMigrated();
  await params;
  return NextResponse.json([]);
}
