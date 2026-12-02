import { NextResponse } from 'next/server';
import { getWeather } from '@/lib/weather';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Today's weather, cached on the server for 30 minutes. */
export async function GET() {
  try {
    return NextResponse.json(await getWeather());
  } catch (err) {
    return NextResponse.json(
      { error: `Weather unavailable: ${(err as Error).message}` },
      { status: 503 },
    );
  }
}
