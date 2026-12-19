import { allCollections, getCollection } from "../lib/catalog.ts";
import type { Db } from "./db.ts";
import { collectionFrom, collectionInfoFrom, loadChanges, type CollectionInfo } from "./live-catalog.ts";
import { freeHandle } from "./products.ts";

export interface CollectionRow extends CollectionInfo {
  added: boolean;
  /** Products the store shows in it now. */
  count: number;
}
/** New ones first, then the catalog's by title. */
export async function listCollections(db: Db, search = ""): Promise<CollectionRow[]> {
  const ch = await loadChanges(db);
  const needle = search.trim().toLowerCase();
  const added = [...ch.collections.values()].filter((c) => c.added).map((c) => c.handle);
  const known = allCollections()
    .map((c) => collectionInfoFrom(ch, c.handle)!)
    .sort((a, b) => a.title.localeCompare(b.title, "ar"));
  return [...added.map((h) => collectionInfoFrom(ch, h)!), ...known]
    .filter((c) => !needle || c.title.toLowerCase().includes(needle))
    .map((c) => ({ ...c, added: added.includes(c.handle), count: collectionFrom(ch, c.handle).length }));
}

/** Handle and title only, for the tick list of the product form. */
export async function collectionChoices(db: Db): Promise<{ value: string; label: string }[]> {
  const changed = await db.query<{ handle: string; title: string }>("SELECT handle, title FROM collections");
  const titles = new Map([
    ...allCollections().map((c) => [c.handle, c.title] as const),
    ...changed.map((c) => [c.handle, c.title] as const),
  ]);
  titles.delete("discounts"); // fills itself with whatever is on sale
  return [...titles].map(([value, label]) => ({ value, label })).sort((a, b) => a.label.localeCompare(b.label, "ar"));
}

export async function getCollectionInfo(db: Db, handle: string): Promise<(CollectionInfo & { added: boolean }) | null> {
  const ch = await loadChanges(db);
  const info = collectionInfoFrom(ch, handle);
  return info && { ...info, added: ch.collections.get(handle)?.added ?? false };
}

type Texts = Pick<CollectionInfo, "title" | "description" | "image">;
export function createCollection(db: Db, c: Texts): Promise<string> {
  return db.tx(async (q) => {
    await q.query("SELECT pg_advisory_xact_lock(7263)"); // two new collections with one name
    const handle = await freeHandle(q, "collections", c.title, (h) => !!getCollection(h));
    await q.query("INSERT INTO collections (handle, title, description, image, added_at) VALUES ($1, $2, $3, $4, now())", [
      handle, c.title, c.description, c.image,
    ]);
    return handle;
  });
}

export async function saveCollection(db: Db, handle: string, c: Texts): Promise<boolean> {
  if (!(await getCollectionInfo(db, handle))) return false;
  await db.query(
    `INSERT INTO collections (handle, title, description, image) VALUES ($1, $2, $3, $4)
     ON CONFLICT (handle) DO UPDATE SET title = EXCLUDED.title, description = EXCLUDED.description, image = EXCLUDED.image`,
    [handle, c.title, c.description, c.image],
  );
  return true;
}

/** Only a collection made here. Its products stay in the store and lose the tick. */
export function deleteCollection(db: Db, handle: string): Promise<boolean> {
  return db.tx(async (q) => {
    const rows = await q.query("DELETE FROM collections WHERE handle = $1 AND added_at IS NOT NULL RETURNING handle", [handle]);
    if (!rows.length) return false;
    await q.query(
      `UPDATE products SET detail = jsonb_set(detail, '{collections}', (detail->'collections') - $1::text)
       WHERE detail->'collections' ? $1::text`,
      [handle],
    );
    return true;
  });
}
