import { NextResponse } from 'next/server';
import { db, ensureMigrated } from '@/lib/db';
import { removeImage } from '@/lib/images';

export const dynamic = 'force-dynamic';

const list = () => db.prepare('SELECT id, name, photo FROM people ORDER BY created_at, rowid').all();

const MAX_NAME = 40;

function validName(raw: unknown): string | { error: string } {
  const name = typeof raw === 'string' ? raw.trim().replace(/\s+/g, ' ') : '';
  if (!name) return { error: 'A name is required' };
  if (name.length > MAX_NAME) return { error: `Keep the name under ${MAX_NAME} characters` };
  return name;
}

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Ctx) {
  ensureMigrated();
  const { id } = await params;
  const body = await request.json().catch(() => null);
  const name = validName(body?.name);
  if (typeof name !== 'string') return NextResponse.json(name, { status: 400 });
  const { changes } = db.prepare('UPDATE people SET name = ? WHERE id = ?').run(name, id);
  if (!changes) return NextResponse.json({ error: 'No such person' }, { status: 404 });
  return NextResponse.json(list());
}

/**
 * Remove a person and everything that's theirs: their pieces (also from anyone's outfits they
 * were shared into), outfits, wear log, plans and Spotify link. Images go too.
 */
export async function DELETE(_request: Request, { params }: Ctx) {
  ensureMigrated();
  const { id } = await params;
  const person = db.prepare('SELECT photo FROM people WHERE id = ?').get(id) as { photo: string | null } | undefined;
  if (!person) return NextResponse.json({ error: 'No such person' }, { status: 404 });

  const images = db.transaction(() => {
    const items = db
      .prepare('SELECT original_path, cutout_path, thumb_path, ai_cutout_path, ai_thumb_path FROM items WHERE owner = ?')
      .all(id) as Record<string, string | null>[];
    // Outfits are theirs, or someone else's that would be left with nothing but their pieces.
    const outfits = db
      .prepare(
        `SELECT id, photo FROM outfits o WHERE o.person = @id OR (
           EXISTS (SELECT 1 FROM outfit_items oi WHERE oi.outfit_id = o.id)
           AND NOT EXISTS (SELECT 1 FROM outfit_items oi JOIN items i ON i.id = oi.item_id
                           WHERE oi.outfit_id = o.id AND i.owner <> @id))`,
      )
      .all({ id }) as { id: number; photo: string | null }[];
    db.prepare('DELETE FROM outfit_plans WHERE person = ?').run(id);
    db.prepare('DELETE FROM wear_log WHERE person = ?').run(id);
    db.prepare('DELETE FROM outfits WHERE id IN (SELECT value FROM json_each(?))').run(
      JSON.stringify(outfits.map((o) => o.id)),
    );
    db.prepare('DELETE FROM items WHERE owner = ?').run(id);
    db.prepare('DELETE FROM people WHERE id = ?').run(id);
    return [person.photo, ...outfits.map((o) => o.photo), ...items.flatMap((i) => Object.values(i))];
  })();
  images.forEach(removeImage);
  return NextResponse.json(list());
}
