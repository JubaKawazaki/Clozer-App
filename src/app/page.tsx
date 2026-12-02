import { ensureMigrated, db } from '@/lib/db';
import { config } from '@/lib/config';

export const dynamic = 'force-dynamic';

export default function StatusPage() {
  ensureMigrated();
  const migrations = db.prepare('SELECT name, applied_at FROM schema_migrations ORDER BY name').all() as {
    name: string;
    applied_at: string;
  }[];
  const tables = db
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name")
    .pluck()
    .all() as string[];

  return (
    <main className="mx-auto max-w-2xl p-8">
      <p className="font-serif text-4xl">Clozer</p>
      <p className="mt-1 text-neutral-500">Étape 1 — socle Next.js + SQLite.</p>

      <section className="mt-8 rounded-xl border border-neutral-200 bg-white p-5">
        <h2 className="text-sm font-semibold tracking-wide text-neutral-500 uppercase">Base</h2>
        <p className="mt-2 font-mono text-sm break-all">{config.dbPath}</p>
        <p className="mt-3 text-sm text-neutral-600">
          {tables.length} tables · {migrations.length} migrations appliquées
        </p>
      </section>

      <section className="mt-4 rounded-xl border border-neutral-200 bg-white p-5">
        <h2 className="text-sm font-semibold tracking-wide text-neutral-500 uppercase">Migrations</h2>
        <ul className="mt-3 space-y-1 font-mono text-sm">
          {migrations.map((m) => (
            <li key={m.name} className="flex justify-between gap-4">
              <span>{m.name}</span>
              <span className="text-neutral-400">{m.applied_at.slice(0, 10)}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-4 rounded-xl border border-neutral-200 bg-white p-5">
        <h2 className="text-sm font-semibold tracking-wide text-neutral-500 uppercase">Tables</h2>
        <p className="mt-3 font-mono text-sm text-neutral-600">{tables.join(' · ')}</p>
      </section>
    </main>
  );
}
