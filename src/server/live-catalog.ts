import type { Card } from "@/lib/catalog";
import { getDb } from "./db";

/**
 * What changed since the catalog export: hidden products, stock counts, prices set by the merchant, and reviews. Pages list
 * products from ./data and lay this over them. Kept for a few seconds; an order always checks the database.
 */
const KEEP_MS = 10_000;
interface Live {
  handle: string;
  free: boolean | null;
  hidden: boolean;
  price_set: boolean;
  price_fils: number | null;
  compare_fils: number | null;
  rating: number | null;
  reviews: number | null;
}
const store = globalThis as unknown as { svLive?: { at: number; map: Promise<Map<string, Live>> } };

async function load() {
  const rows = await (await getDb()).query<Live>(
    `SELECT handle, stock > reserved AS free, hidden, price_set, price_fils, compare_fils, r.rating, r.reviews
     FROM products LEFT JOIN (
       SELECT handle, avg(rating)::float8 AS rating, count(*)::int AS reviews
       FROM reviews WHERE status = 'published' GROUP BY handle
     ) r USING (handle)
     WHERE stock IS NOT NULL OR price_set OR hidden OR r.reviews IS NOT NULL`,
  );
  return new Map(rows.map((r) => [r.handle, r]));
}

export function forgetLive() {
  store.svLive = undefined;
}

async function changes(): Promise<Map<string, Live>> {
  if (!store.svLive || Date.now() - store.svLive.at > KEEP_MS) store.svLive = { at: Date.now(), map: load() };
  try {
    return await store.svLive.map;
  } catch (e) {
    // browsing keeps working without the database
    console.error("live catalog:", e instanceof Error ? e.message : "unknown");
    return new Map();
  }
}

const dirhams = (fils: number | null) => (fils == null ? null : fils / 100);

export async function withLive(cards: Card[]): Promise<Card[]> {
  const map = await changes();
  if (!map.size) return cards;
  return cards.filter((c) => !map.get(c.h)?.hidden).map((c) => {
    const l = map.get(c.h);
    if (!l) return c;
    return {
      ...c,
      a: l.free ?? c.a,
      p: l.price_set ? dirhams(l.price_fils) : c.p,
      c: l.price_set ? dirhams(l.compare_fils) : c.c,
      r: l.rating ?? undefined,
      n: l.reviews ?? undefined,
    };
  });
}

/** The product as it is sold now, or null when the merchant hid it. */
export async function liveProduct<T extends { handle: string; price: number | null; compareAt: number | null; available: boolean }>(
  p: T,
): Promise<T | null> {
  const l = (await changes()).get(p.handle);
  if (!l) return p;
  if (l.hidden) return null;
  return {
    ...p,
    available: l.free ?? p.available,
    price: l.price_set ? dirhams(l.price_fils) : p.price,
    compareAt: l.price_set ? dirhams(l.compare_fils) : p.compareAt,
  };
}
