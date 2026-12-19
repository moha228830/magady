import { slugify, type ProductContent } from "../domain/product.ts";
import { getCards, getProduct } from "../lib/catalog.ts";
import type { Db, Queryable } from "./db.ts";
import { setStock } from "./inventory.ts";

export interface EditableProduct extends ProductContent {
  handle: string;
  /** Created here, so it can be deleted. */
  added: boolean;
}

/** The product's texts and pictures as the store shows them now. */
export async function getContent(db: Db, handle: string): Promise<EditableProduct | null> {
  const [row] = await db.query<{ title: string; sku: string; detail: ProductContent | null; added: boolean }>(
    "SELECT title, sku, detail, added_at IS NOT NULL AS added FROM products WHERE handle = $1",
    [handle],
  );
  if (!row) return null;
  if (row.detail) return { ...row.detail, handle, added: row.added };
  const p = getProduct(handle);
  return {
    handle, added: row.added, title: row.title, sku: row.sku, vendor: p?.vendor ?? "", html: p?.html ?? "",
    images: p?.images.map((i) => i.src) ?? [], tags: p?.tags ?? [], collections: p?.collections ?? [],
  };
}

export async function saveContent(db: Db, handle: string, c: ProductContent): Promise<boolean> {
  const rows = await db.query(
    "UPDATE products SET detail = $2::text::jsonb, title = $3, sku = $4, image = $5 WHERE handle = $1 RETURNING handle",
    [handle, JSON.stringify(c), c.title, c.sku, c.images[0] ?? null],
  );
  return rows.length > 0;
}

/** A free address made from the title: "name", "name-2", "name-3"… */
export async function freeHandle(
  q: Queryable,
  table: "products" | "collections",
  title: string,
  taken: (handle: string) => boolean = () => false,
): Promise<string> {
  const base = slugify(title);
  for (let n = 1; ; n++) {
    const handle = n === 1 ? base : `${base}-${n}`;
    if (!taken(handle) && !(await q.query(`SELECT 1 FROM ${table} WHERE handle = $1`, [handle])).length) return handle;
  }
}

/** Returns the new product's address. `stock` null = not counted, sold without a limit. */
export async function createProduct(
  db: Db,
  c: ProductContent,
  sale: { price: number; compare: number | null; stock: number | null; hidden: boolean },
): Promise<string> {
  const handle = await db.tx(async (q) => {
    await q.query("SELECT pg_advisory_xact_lock(7262)"); // two new products with one name
    const free = await freeHandle(q, "products", c.title);
    await q.query(
      `INSERT INTO products (handle, title, sku, image, price_fils, compare_fils, price_set, available, hidden, detail, added_at)
       VALUES ($1, $2, $3, $4, $5, $6, true, true, $7, $8::text::jsonb, now())`,
      [free, c.title, c.sku, c.images[0] ?? null, sale.price, sale.compare, sale.hidden, JSON.stringify(c)],
    );
    return free;
  });
  if (sale.stock != null) await setStock(db, handle, sale.stock);
  return handle;
}

/** Only a product created here, and not while an open order holds it. Orders keep their own copy of its name and price. */
export async function deleteProduct(db: Db, handle: string): Promise<boolean> {
  const rows = await db.query(
    `DELETE FROM products WHERE handle = $1 AND added_at IS NOT NULL AND reserved = 0
       AND NOT EXISTS (SELECT 1 FROM order_items i JOIN orders o ON o.id = i.order_id
         WHERE i.handle = $1 AND o.status IN ('pending','confirmed','shipped')) RETURNING handle`,
    [handle],
  );
  return rows.length > 0;
}

/** Every brand in use, for the suggestions of the product form. */
export async function vendorChoices(db: Db): Promise<string[]> {
  const written = await db.query<{ v: string }>("SELECT DISTINCT detail->>'vendor' AS v FROM products WHERE detail IS NOT NULL");
  return [...new Set([...written.map((r) => r.v), ...getCards().map((c) => c.v)])].filter(Boolean).sort((a, b) => a.localeCompare(b, "ar"));
}
