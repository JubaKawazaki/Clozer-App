import fs from 'node:fs/promises';
import path from 'node:path';
import { NextResponse } from 'next/server';
import { config } from '@/lib/config';

export const dynamic = 'force-dynamic';

const TYPES: Record<string, string> = {
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
};

/**
 * Serves files from the data images folder. Image names are random and never rewritten, so
 * they can be cached forever.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const { path: segments } = await params;
  const abs = path.resolve(config.imagesDir, ...segments);
  // Never serve outside the images folder (encoded ".." segments included).
  if (abs !== config.imagesDir && !abs.startsWith(config.imagesDir + path.sep)) {
    return new NextResponse('Not found', { status: 404 });
  }
  try {
    const file = await fs.readFile(abs);
    return new NextResponse(new Uint8Array(file), {
      headers: {
        'Content-Type': TYPES[path.extname(abs).toLowerCase()] ?? 'application/octet-stream',
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    });
  } catch {
    return new NextResponse('Not found', { status: 404 });
  }
}
