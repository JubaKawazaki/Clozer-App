import path from 'node:path';

const num = (v: string | undefined, fallback: number) => {
  const n = Number(v);
  return v !== undefined && v !== '' && Number.isFinite(n) ? n : fallback;
};

const dataDir = path.join(process.cwd(), 'data');

export const config = {
  lat: num(process.env.LAT, 40.7128),
  lon: num(process.env.LON, -74.006),
  idleTimeoutSeconds: num(process.env.IDLE_TIMEOUT_SECONDS, 90),
  rembgUrl: (process.env.REMBG_URL ?? 'http://localhost:7000').replace(/\/$/, ''),
  rembgModel: process.env.REMBG_MODEL ?? 'isnet-general-use',
  dataDir,
  dbPath: path.join(dataDir, 'closet.db'),
  imagesDir: path.join(dataDir, 'images'),
  migrationsDir: path.join(process.cwd(), 'migrations'),
};

/** Today's date as YYYY-MM-DD in the app's TZ (Node honours the TZ env var). */
export function today(d = new Date()): string {
  return d.toLocaleDateString('en-CA');
}
