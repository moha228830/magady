import { DEFAULT_LOCALE, type Locale } from "../domain/locale.ts";
import type { ProductContent } from "../domain/product.ts";
import { textToHtml } from "../domain/rich-text.ts";
import { englishHtml, getCard, getCards, getCollection, getCollectionInfo, getProduct, saleCards, searchCards, type Card, type ProductDetail } from "../lib/catalog.ts";
import { getDb, type Db } from "./db.ts";

/**
 * The catalog as it is sold now: the export in ./data with the merchant's changes from the database laid over it. Store
 * pages read products and collections here only. Kept for a few seconds; an order always checks the database.
 */
const KEEP_MS = 10_000;
interface LiveProduct {
  handle: string;
  free: boolean | null;
  available: boolean;
  hidden: boolean;
  added: boolean;
  detail: ProductContent | null;
  price_set: boolean;
  price_fils: number | null;
  compare_fils: number | null;
  rating: number | null;
  reviews: number | null;
}
interface LiveCollection {
  handle: string;
  title: string;
  description: string;
  image: string | null;
  added: boolean;
}
/** Both newest first. */
export interface Changes {
  products: Map<string, LiveProduct>;
  collections: Map<string, LiveCollection>;
}
const store = globalThis as unknown as { svLive?: { at: number; changes: Promise<Changes> } };

export async function loadChanges(db: Db): Promise<Changes> {
  const [products, collections] = await Promise.all([
    db.query<LiveProduct>(
      `SELECT handle, stock > reserved AS free, available, hidden, added_at IS NOT NULL AS added, detail, price_set, price_fils,
         compare_fils, r.rating, r.reviews
       FROM products LEFT JOIN (
         SELECT handle, avg(rating)::float8 AS rating, count(*)::int AS reviews
         FROM reviews WHERE status = 'published' GROUP BY handle
       ) r USING (handle)
       WHERE stock IS NOT NULL OR price_set OR hidden OR detail IS NOT NULL OR r.reviews IS NOT NULL
       ORDER BY added_at DESC NULLS LAST, handle`,
    ),
    db.query<LiveCollection>(
      "SELECT handle, title, description, image, added_at IS NOT NULL AS added FROM collections ORDER BY added_at DESC NULLS LAST, handle",
    ),
  ]);
  return { products: new Map(products.map((r) => [r.handle, r])), collections: new Map(collections.map((r) => [r.handle, r])) };
}

/** The next page shows changes at once instead of after a few seconds. */
export function forgetLive() {
  store.svLive = undefined;
}

async function current(): Promise<Changes> {
  if (!store.svLive || Date.now() - store.svLive.at > KEEP_MS) store.svLive = { at: Date.now(), changes: getDb().then(loadChanges) };
  try {
    return await store.svLive.changes;
  } catch (e) {
    // browsing keeps working without the database
    console.error("live catalog:", e instanceof Error ? e.message : "unknown");
    return { products: new Map(), collections: new Map() };
  }
}

const dirhams = (fils: number | null) => (fils == null ? null : fils / 100);

/* ------------------------------------------------------------------ the export + changes */

/** A product's card as sold now, or null when it is hidden or unknown. */
function cardOf(ch: Changes, handle: string): Card | null {
  const base = getCard(handle);
  const l = ch.products.get(handle);
  if (!l) return base ?? null;
  if (l.hidden) return null;
  const d = l.detail;
  const text = d
    ? { h: handle, t: d.title, te: null, v: d.vendor, i: d.images[0] ?? null, i2: d.images[1] ?? null, g: d.tags }
    : base;
  if (!text) return null;
  const priced = l.price_set || !base;
  const price = (priced ? dirhams(l.price_fils) : base.p) || null;
  return {
    ...text,
    a: price != null && (l.free ?? base?.a ?? l.available), // nothing is given away for want of a price
    p: price,
    c: priced ? dirhams(l.compare_fils) : base.c,
    r: l.rating ?? undefined,
    n: l.reviews ?? undefined,
  };
}
export const cardsFrom = (ch: Changes, handles: string[]): Card[] =>
  handles.map((h) => cardOf(ch, h)).filter((c): c is Card => c !== null);

const handlesWhere = (ch: Changes, test: (l: LiveProduct) => unknown) => [...ch.products.values()].filter(test).map((l) => l.handle);
const allFrom = (ch: Changes): Card[] => cardsFrom(ch, [...handlesWhere(ch, (l) => l.added), ...getCards().map((c) => c.h)]);

/** An edited product is in the collections the merchant ticked, and comes first there; any other is where the export has it. */
export function collectionFrom(ch: Changes, handle: string): Card[] {
  if (handle === "all") return allFrom(ch);
  if (handle === "discounts") return saleCards(allFrom(ch));
  const base = getCollection(handle)?.items ?? [];
  const known = new Set(base);
  const joined = handlesWhere(ch, (l) => l.detail?.collections.includes(handle) && !known.has(l.handle));
  const kept = base.filter((h) => ch.products.get(h)?.detail?.collections.includes(handle) ?? true);
  return cardsFrom(ch, [...joined, ...kept]);
}

export function searchFrom(ch: Changes, term: string): Card[] {
  const edited = cardsFrom(ch, handlesWhere(ch, (l) => l.detail)).map((card) => ({ card, sku: ch.products.get(card.h)?.detail?.sku ?? "" }));
  return cardsFrom(ch, searchCards(term, edited).map((c) => c.h));
}

/** Text the merchant wrote in the dashboard is shown as written, in every language. */
export function productFrom(ch: Changes, handle: string, locale: Locale = DEFAULT_LOCALE): ProductDetail | null {
  let base = getProduct(handle);
  if (base && locale === "en") base = { ...base, html: englishHtml(handle), titleEn: null };
  const l = ch.products.get(handle);
  if (!l) return base ?? null;
  const card = cardOf(ch, handle);
  if (!card) return null;
  const sale = { price: card.p, compareAt: card.c, available: card.a };
  if (!l.detail) return base ? { ...base, ...sale } : null;
  const { images, ...text } = l.detail;
  return {
    ...text, ...sale, handle, titleEn: null, type: base?.type ?? "", grams: base?.grams ?? 0,
    images: images.map((src) => ({ src, w: null, h: null })),
  };
}

export interface CollectionInfo {
  handle: string;
  title: string;
  /** HTML. */
  description: string;
  image: string | null;
}
export function collectionInfoFrom(ch: Changes, handle: string, locale: Locale = DEFAULT_LOCALE): CollectionInfo | null {
  const changed = ch.collections.get(handle);
  if (changed) return { handle, title: changed.title, description: textToHtml(changed.description), image: changed.image };
  const c = getCollection(handle);
  const text = getCollectionInfo(handle, locale);
  return c && text ? { handle, title: text.title, description: text.description, image: c.image } : null;
}

/* ------------------------------------------------------------------ for pages */

export const cardsOf = async (handles: string[]) => cardsFrom(await current(), handles);
export const collectionCards = async (handle: string) => collectionFrom(await current(), handle);
export const findCards = async (term: string) => searchFrom(await current(), term);
export const findProduct = async (handle: string, locale?: Locale) => productFrom(await current(), handle, locale);
export const findCollection = async (handle: string, locale?: Locale) => collectionInfoFrom(await current(), handle, locale);
/** Collections made in the dashboard: the menu comes from the export and does not know them. */
export const addedCollections = async () => [...(await current()).collections.values()].filter((c) => c.added);

/** Products to suggest beside this one that can be ordered: same collections, else same brand. */
export async function relatedCards(p: ProductDetail, limit = 12): Promise<Card[]> {
  const ch = await current();
  const out = new Map<string, Card>();
  const take = (cards: Card[]) => {
    for (const c of cards) if (out.size < limit && c.a && c.h !== p.handle) out.set(c.h, c);
  };
  for (const h of p.collections.slice(0, 2)) if (out.size < limit) take(collectionFrom(ch, h));
  if (out.size < limit && p.vendor) take(allFrom(ch).filter((c) => c.v === p.vendor));
  return [...out.values()];
}
