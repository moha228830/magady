import { parseQty } from "../lib/order-status.ts";
import { contains } from "./admin-orders.ts";
import type { Db } from "./db.ts";

export const PRODUCTS_PER_PAGE = 50;
export const LOW_STOCK = 5;
const FILTERS = {
  uncounted: "stock IS NULL",
  low: `stock - reserved BETWEEN 1 AND ${LOW_STOCK}`,
  out: "stock - reserved <= 0",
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
  stock: number | null;
  reserved: number;
}

export async function listStock(db: Db, f: { filter?: StockFilter; search?: string; page: number }) {
  const words = (f.search ?? "").trim().split(/\s+/).filter(Boolean).slice(0, 6);
  const params = words.map(contains);
  const where = [
    f.filter ? FILTERS[f.filter] : "true",
    ...words.map((_, i) => `(title ILIKE $${i + 1} OR sku ILIKE $${i + 1} OR handle ILIKE $${i + 1})`),
  ].join(" AND ");
  const [{ n }] = await db.query<{ n: number }>(`SELECT count(*)::int AS n FROM products WHERE ${where}`, params);
  const rows = await db.query<StockRow>(
    `SELECT handle, title, sku, image, price_fils, compare_fils, available, stock, reserved FROM products
     WHERE ${where} ORDER BY title, handle LIMIT ${PRODUCTS_PER_PAGE} OFFSET ${(f.page - 1) * PRODUCTS_PER_PAGE}`,
    params,
  );
  return { rows, total: n };
}

/** `stock` is what is on the shelf, including units reserved for open orders. NULL = stop counting. */
export async function setStock(db: Db, handle: string, stock: number | null): Promise<boolean> {
  const rows = await db.query(
    `UPDATE products SET stock = $2::int
     WHERE handle = $1 AND ($2::int IS NULL OR reserved <= $2::int) RETURNING handle`,
    [handle, stock],
  );
  return rows.length > 0;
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

/** Minimal CSV reader: quotes, and the separators Excel uses (comma, semicolon, tab). */
export function parseCsv(text: string): string[][] {
  const src = text.replace(/^\uFEFF/, "");
  const head = src.split(/\r?\n/, 1)[0];
  const sep = [",", ";", "\t"].reduce((a, b) => (head.split(b).length > head.split(a).length ? b : a));
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  const endRow = () => {
    rows.push([...row, cell]);
    row = [];
    cell = "";
  };
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch !== '"') cell += ch;
      else if (src[i + 1] === '"') cell += src[++i];
      else quoted = false;
    } else if (ch === '"' && !cell) {
      quoted = true;
    } else if (ch === sep) {
      row.push(cell);
      cell = "";
    } else if (ch === "\n") {
      endRow();
    } else if (ch !== "\r") {
      cell += ch;
    }
  }
  if (cell || row.length) endRow();
  return rows;
}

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
    const done = await q.query(
      `UPDATE products p SET stock = r.qty FROM jsonb_to_recordset($1::jsonb) AS r(handle text, qty int)
       WHERE p.handle = r.handle AND r.qty >= p.reserved RETURNING p.handle`,
      [rows],
    );
    report.updated = done.length;
  });
  report.problems.sort((a, b) => a.line - b.line);
  return report;
}

/** Every product as a sheet to fill in and upload again. */
export async function exportStock(db: Db): Promise<string> {
  const rows = await db.query<StockRow>("SELECT handle, sku, title, stock FROM products ORDER BY title, handle");
  const quote = (v: string) => `"${v.replace(/"/g, '""')}"`;
  // a leading = + - @ would run as a formula in Excel
  const text = (v: string) => quote(/^[=+\-@\t\r]/.test(v) ? `'${v}` : v);
  const lines = rows.map((r) => [quote(r.handle), text(r.sku), text(r.title), r.stock ?? ""].join(","));
  return `\uFEFF${["handle,sku,title,quantity", ...lines].join("\r\n")}\r\n`;
}
