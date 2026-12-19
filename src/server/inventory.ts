import { parseQty } from "../domain/numbers.ts";
import { contains, parseCsv, toCsv } from "./csv.ts";
import type { Db } from "./db.ts";

export const PRODUCTS_PER_PAGE = 50;
export const LOW_STOCK = 5;
const FILTERS = {
  uncounted: "stock IS NULL",
  low: `stock - reserved BETWEEN 1 AND ${LOW_STOCK}`,
  out: "stock - reserved <= 0",
  sale: "compare_fils > price_fils",
  hidden: "hidden",
  added: "added_at IS NOT NULL",
};
export type StockFilter = keyof typeof FILTERS;
export const isStockFilter = (v: unknown): v is StockFilter => typeof v === "string" && Object.hasOwn(FILTERS, v);

export interface StockRow {
  handle: string;
  title: string;
  sku: string;
  image: string | null;
  price_fils: number | null;
  compare_fils: number | null;
  available: boolean;
  hidden: boolean;
  stock: number | null;
  reserved: number;
}
const COLUMNS = "handle, title, sku, image, price_fils, compare_fils, available, hidden, stock, reserved";

export async function listStock(db: Db, f: { filter?: StockFilter; search?: string; page: number }) {
  const words = (f.search ?? "").trim().split(/\s+/).filter(Boolean).slice(0, 6);
  const params = words.map(contains);
  const where = [
    f.filter ? FILTERS[f.filter] : "true",
    ...words.map((_, i) => `(title ILIKE $${i + 1} OR sku ILIKE $${i + 1} OR handle ILIKE $${i + 1})`),
  ].join(" AND ");
  const [{ n }] = await db.query<{ n: number }>(`SELECT count(*)::int AS n FROM products WHERE ${where}`, params);
  const rows = await db.query<StockRow>(
    `SELECT ${COLUMNS} FROM products
     WHERE ${where} ORDER BY title, handle LIMIT ${PRODUCTS_PER_PAGE} OFFSET ${(f.page - 1) * PRODUCTS_PER_PAGE}`,
    params,
  );
  return { rows, total: n };
}

/** `stock` is what is on the shelf, including units reserved for open orders. NULL = stop counting. */
export async function setStock(db: Db, handle: string, stock: number | null): Promise<boolean> {
  return db.tx(async (q) => {
    const [p] = await q.query<{ stock: number | null; reserved: number }>(
      "SELECT stock, reserved FROM products WHERE handle = $1 FOR UPDATE",
      [handle],
    );
    if (!p || (stock != null && stock < p.reserved)) return false;
    if (p.stock === stock) return true;
    await q.query("UPDATE products SET stock = $2 WHERE handle = $1", [handle, stock]);
    await q.query("INSERT INTO stock_moves (handle, was, now, why) VALUES ($1, $2, $3, 'count')", [handle, p.stock, stock]);
    return true;
  });
}

/** A hidden product disappears from the store and cannot be ordered. Its old orders stay as they were. */
export async function setHidden(db: Db, handle: string, hidden: boolean): Promise<boolean> {
  return (await db.query("UPDATE products SET hidden = $2 WHERE handle = $1 RETURNING handle", [handle, hidden])).length > 0;
}

export interface StockMove {
  was: number | null;
  now: number | null;
  why: "count" | "sheet" | "shipped" | "returned";
  order_number: string | null;
  at: Date;
}
export async function getStockItem(db: Db, handle: string) {
  const [product] = await db.query<StockRow>(`SELECT ${COLUMNS} FROM products WHERE handle = $1`, [handle]);
  if (!product) return null;
  const [moves, [sold]] = await Promise.all([
    db.query<StockMove>("SELECT was, now, why, order_number, at FROM stock_moves WHERE handle = $1 ORDER BY id DESC LIMIT 50", [handle]),
    db.query<{ units: number; orders: number; fils: number }>(
      `SELECT COALESCE(sum(i.qty), 0)::int AS units, count(*)::int AS orders, COALESCE(sum(i.qty * i.unit_fils), 0)::float8 AS fils
       FROM order_items i JOIN orders o ON o.id = i.order_id WHERE i.handle = $1 AND o.status NOT IN ('cancelled','returned')`,
      [handle],
    ),
  ]);
  return { product, moves, sold };
}

/** `compare` is the crossed-out price before a discount; it must be higher than the price. */
export async function setPrice(db: Db, handle: string, price: number, compare: number | null): Promise<boolean> {
  if (price <= 0 || (compare != null && compare <= price)) return false;
  const rows = await db.query(
    "UPDATE products SET price_fils = $2, compare_fils = $3, price_set = true WHERE handle = $1 RETURNING handle",
    [handle, price, compare],
  );
  return rows.length > 0;
}

/* ------------------------------------------------------------------ spreadsheet */

export interface ImportReport {
  updated: number;
  /** Rows with an empty quantity, left as they are. */
  blank: number;
  problems: { line: number; product: string; why: "quantity" | "unknown" | "reserved" | "repeated" }[];
}

/** Sets stock from a sheet with `handle` and `quantity` columns. Good rows are saved, bad ones reported. */
export async function importStock(db: Db, text: string): Promise<ImportReport | "columns"> {
  const [head = [], ...body] = parseCsv(text);
  const col = (name: string) => head.findIndex((h) => h.trim().toLowerCase() === name);
  const h = col("handle");
  const n = col("quantity");
  if (h < 0 || n < 0) return "columns";

  const report: ImportReport = { updated: 0, blank: 0, problems: [] };
  const wanted = new Map<string, { line: number; qty: number }>();
  body.forEach((r, i) => {
    const line = i + 2;
    const product = (r[h] ?? "").trim();
    const raw = (r[n] ?? "").trim();
    if (!raw) {
      if (product) report.blank++;
      return;
    }
    const qty = parseQty(raw);
    if (qty == null) report.problems.push({ line, product, why: "quantity" });
    else if (wanted.has(product)) report.problems.push({ line, product, why: "repeated" });
    else wanted.set(product, { line, qty });
  });

  await db.tx(async (q) => {
    const rows = JSON.stringify([...wanted].map(([handle, w]) => ({ handle, qty: w.qty })));
    const found = await q.query<{ handle: string; reserved: number }>(
      `SELECT handle, reserved FROM products
       WHERE handle IN (SELECT handle FROM jsonb_to_recordset($1::jsonb) AS r(handle text))
       ORDER BY handle COLLATE "C" FOR UPDATE`,
      [rows],
    );
    const reserved = new Map(found.map((f) => [f.handle, f.reserved]));
    for (const [product, w] of wanted) {
      const r = reserved.get(product);
      if (r == null) report.problems.push({ line: w.line, product, why: "unknown" });
      else if (w.qty < r) report.problems.push({ line: w.line, product, why: "reserved" });
    }
    const [{ n: updated }] = await q.query<{ n: number }>(
      `WITH r AS (SELECT r.handle, r.qty, p.stock AS was FROM jsonb_to_recordset($1::jsonb) AS r(handle text, qty int)
         JOIN products p USING (handle) WHERE r.qty >= p.reserved),
       done AS (UPDATE products p SET stock = r.qty FROM r WHERE p.handle = r.handle),
       log AS (INSERT INTO stock_moves (handle, was, now, why)
         SELECT handle, was, qty, 'sheet' FROM r WHERE was IS DISTINCT FROM qty)
       SELECT count(*)::int AS n FROM r`,
      [rows],
    );
    report.updated = updated;
  });
  report.problems.sort((a, b) => a.line - b.line);
  return report;
}

/** Every product as a sheet to fill in and upload again. */
export async function exportStock(db: Db): Promise<string> {
  const rows = await db.query<StockRow>("SELECT handle, sku, title, stock FROM products ORDER BY title, handle");
  return toCsv(["handle", "sku", "title", "quantity"], rows.map((r) => [{ exact: r.handle }, r.sku, r.title, r.stock ?? ""]));
}
