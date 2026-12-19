import path from "node:path";
import { readDataFile } from "../lib/data-files.ts";
import { MIGRATIONS } from "./schema.ts";

export interface Queryable {
  query<T>(sql: string, params?: unknown[]): Promise<T[]>;
}
export interface Db extends Queryable {
  exec(sql: string): Promise<unknown>;
  tx<T>(fn: (q: Queryable) => Promise<T>): Promise<T>;
  close(): Promise<void>;
}

/** Embedded PostgreSQL (development and tests). No `dir` = in memory. */
export async function openPglite(dir?: string): Promise<Db> {
  const { PGlite } = await import("@electric-sql/pglite");
  const pg = dir ? await PGlite.create(dir) : await PGlite.create();
  return {
    query: async <T>(sql: string, params?: unknown[]) => (await pg.query<T>(sql, params)).rows,
    exec: (sql) => pg.exec(sql),
    tx: (fn) =>
      pg.transaction((t) =>
        fn({ query: async <T>(sql: string, params?: unknown[]) => (await t.query<T>(sql, params)).rows }),
      ),
    close: () => pg.close(),
  };
}

export async function openPostgres(url: string): Promise<Db> {
  const { Pool } = await import("pg");
  const pool = new Pool({ connectionString: url, max: 10 });
  pool.on("error", (e) => console.error("postgres pool:", e.message));
  return {
    query: async <T>(sql: string, params?: unknown[]) => (await pool.query(sql, params)).rows as T[],
    exec: (sql) => pool.query(sql),
    async tx(fn) {
      const c = await pool.connect();
      let broken: Error | undefined;
      try {
        await c.query("BEGIN");
        const out = await fn({
          query: async <T>(sql: string, params?: unknown[]) => (await c.query(sql, params)).rows as T[],
        });
        await c.query("COMMIT");
        return out;
      } catch (e) {
        await c.query("ROLLBACK").catch((r: Error) => (broken = r));
        throw e;
      } finally {
        c.release(broken);
      }
    },
    close: () => pool.end(),
  };
}

export async function migrate(db: Db) {
  await db.exec("CREATE TABLE IF NOT EXISTS migrations (id text PRIMARY KEY, at timestamptz NOT NULL DEFAULT now())");
  const done = new Set((await db.query<{ id: string }>("SELECT id FROM migrations")).map((r) => r.id));
  for (const m of MIGRATIONS) {
    if (done.has(m.id)) continue;
    // the insert fails if another server applied it meanwhile, which undoes this copy
    await db.exec(`BEGIN;SELECT pg_advisory_xact_lock(7261);${m.sql};INSERT INTO migrations (id) VALUES ('${m.id}');COMMIT;`);
  }
}

export interface SeedProduct {
  handle: string;
  title: string;
  sku: string;
  image: string | null;
  price_fils: number | null;
  compare_fils: number | null;
  available: boolean;
}

/** Adds or refreshes products from the catalog. What the merchant set here (stock, prices, texts, pictures) stays. */
export async function importProducts(db: Db, rows: SeedProduct[]) {
  for (let i = 0; i < rows.length; i += 2000) {
    await db.query(
      `INSERT INTO products (handle, title, sku, image, price_fils, compare_fils, available)
       SELECT * FROM jsonb_to_recordset($1::jsonb)
         AS r(handle text, title text, sku text, image text, price_fils int, compare_fils int, available boolean)
       ON CONFLICT (handle) DO UPDATE SET
         title = CASE WHEN products.detail IS NULL THEN EXCLUDED.title ELSE products.title END,
         sku = CASE WHEN products.detail IS NULL THEN EXCLUDED.sku ELSE products.sku END,
         image = CASE WHEN products.detail IS NULL THEN EXCLUDED.image ELSE products.image END,
         price_fils = CASE WHEN products.price_set THEN products.price_fils ELSE EXCLUDED.price_fils END,
         compare_fils = CASE WHEN products.price_set THEN products.compare_fils ELSE EXCLUDED.compare_fils END,
         available = EXCLUDED.available`,
      [JSON.stringify(rows.slice(i, i + 2000))],
    );
  }
}

/** The exported catalog (./data) as database rows. */
export function readCatalogProducts(): SeedProduct[] {
  const sku = new Map<string, string>();
  for (let n = 0; n < 128; n++) {
    const shard: Record<string, { sku?: string }> = readDataFile(`products/${String(n).padStart(3, "0")}.json`);
    for (const [h, p] of Object.entries(shard)) sku.set(h, p.sku ?? "");
  }
  const fils = (n: number | null) => (n == null ? null : Math.round(n * 100));
  type Row = { h: string; t: string; i: string | null; p: number | null; c: number | null; a: boolean };
  return readDataFile<Row[]>("cards.json").map((c) => ({
    handle: c.h,
    title: c.t,
    sku: sku.get(c.h) ?? "",
    image: c.i,
    price_fils: fils(c.p),
    compare_fils: fils(c.c),
    available: c.a,
  }));
}

async function openDefault(): Promise<Db> {
  // a throw-away demo: everything is forgotten when it stops
  const memory = process.env.EMBEDDED_DB === "memory";
  const url = memory ? undefined : process.env.DATABASE_URL;
  if (!url && !memory && process.env.NODE_ENV === "production") throw new Error("DATABASE_URL is required in production");
  const db = url ? await openPostgres(url) : await openPglite(memory ? undefined : path.join(process.cwd(), ".pglite"));
  try {
    await migrate(db);
    // only an empty database is filled here; `npm run db:setup` refreshes the catalog of a live one
    const [{ n }] = await db.query<{ n: number }>("SELECT count(*)::int AS n FROM products");
    if (!n) await importProducts(db, readCatalogProducts());
    return db;
  } catch (e) {
    await db.close().catch(() => {});
    throw e;
  }
}

// kept on globalThis so dev hot reloads reuse the one connection
const store = globalThis as unknown as { svDb?: Promise<Db> };
export function getDb(): Promise<Db> {
  store.svDb ??= openDefault().catch((e) => {
    store.svDb = undefined;
    throw e;
  });
  return store.svDb;
}
