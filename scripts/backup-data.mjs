/**
 * Dated backup of the local data folder (SQLite database + images).
 *
 * `data/` is gitignored, so this is the only copy of the real profiles, clothes and
 * photos. Run it before risky steps: `node scripts/backup-data.mjs`.
 *
 * The database is copied with SQLite's online backup API, so it stays consistent even
 * while the dev server is running. Images are copied as-is.
 */
import { cp, mkdir, readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import Database from 'better-sqlite3';

const root = process.cwd();
const dataDir = path.join(root, 'data');
const dbPath = path.join(dataDir, 'closet.db');
const imagesDir = path.join(dataDir, 'images');

const pad = (n) => String(n).padStart(2, '0');
const now = new Date();
const stamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}_${pad(
  now.getHours(),
)}${pad(now.getMinutes())}${pad(now.getSeconds())}`;

const outDir = path.join(root, 'backups', stamp);
await mkdir(outDir, { recursive: true });

// The database: use the backup API so a running server can't leave a torn file.
const db = new Database(dbPath, { readonly: true, fileMustExist: true });
try {
  await db.backup(path.join(outDir, 'closet.db'));
} finally {
  db.close();
}

// Images: skip the folder entirely when nothing has been uploaded yet.
let imageCount = 0;
try {
  await cp(imagesDir, path.join(outDir, 'images'), { recursive: true });
  imageCount = (await readdir(imagesDir, { recursive: true })).length;
} catch (e) {
  if (e.code !== 'ENOENT') throw e;
}

const mb = (bytes) => `${(bytes / 1024 / 1024).toFixed(1)} MB`;
const dbSize = (await stat(path.join(outDir, 'closet.db'))).size;
console.log(`Backup written to ${outDir}`);
console.log(`  closet.db  ${mb(dbSize)}`);
console.log(`  images/    ${imageCount} file(s)`);
