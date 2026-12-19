/**
 * Server-side access to the exported Shopivet catalog in ./data (built by scripts/build_site_data.py).
 * Files are read once per server process and kept in memory.
 */
import { createHash } from "node:crypto";
import { readDataFile as readJson } from "./data-files";

const SHARDS = 128;
export const PAGE_SIZE = 20; // the source lists 20 products per page

/** One product as its card shows it. */
export interface Product {
  title: string;
  href: string;
  handle: string | null;
  vendor: string | null;
  image: string | null;
  hoverImage: string | null;
  price: string;
  compareAt: string | null;
  salePercent: number | null;
  rating: number | null;
  reviews: number;
  /** false = sold out; missing on the home page's hand-picked products */
  available?: boolean;
}

/** Listing fields of one product (short keys keep cards.json small). */
export interface Card {
  h: string; // handle
  t: string; // title (Arabic store)
  te: string | null; // English title when different
  v: string; // vendor
  p: number | null; // price, AED
  c: number | null; // compare-at price, AED
  a: boolean; // available
  i: string | null; // first image
  i2: string | null; // second image
  g: string[]; // tags, lower-case
  r?: number; // average rating of published reviews
  n?: number; // published reviews
}

export interface CollectionData {
  handle: string;
  title: string;
  description: string;
  image: string | null;
  count: number;
  /** true while the product list is inferred from tags/vendor instead of pulled from the store */
  approx: boolean;
  items: string[];
}

export interface ProductDetail {
  handle: string;
  title: string;
  titleEn: string | null;
  vendor: string;
  type: string;
  sku: string;
  price: number | null;
  compareAt: number | null;
  available: boolean;
  grams: number;
  images: { src: string; w: number | null; h: number | null }[];
  html: string;
  tags: string[];
  collections: string[];
}

let cardList: Card[] | null = null;
let cardMap: Map<string, Card> | null = null;
let collectionMap: Map<string, CollectionData> | null = null;
const shardCache = new Map<number, Record<string, ProductDetail>>();

export function getCards(): Card[] {
  if (!cardList) {
    cardList = readJson<Card[]>("cards.json");
    cardMap = new Map(cardList.map((c) => [c.h, c]));
  }
  return cardList;
}

export function getCard(handle: string): Card | undefined {
  getCards();
  return cardMap!.get(handle);
}

export function getCollection(handle: string): CollectionData | undefined {
  if (!collectionMap) {
    collectionMap = new Map(readJson<CollectionData[]>("collections.json").map((c) => [c.handle, c]));
  }
  return collectionMap.get(handle);
}

/** Must match shard_of() in scripts/build_site_data.py. */
function shardOf(handle: string): number {
  return parseInt(createHash("md5").update(handle, "utf8").digest("hex").slice(0, 8), 16) % SHARDS;
}

export function getProduct(handle: string): ProductDetail | undefined {
  const n = shardOf(handle);
  let shard = shardCache.get(n);
  if (!shard) {
    shard = readJson<Record<string, ProductDetail>>(`products/${String(n).padStart(3, "0")}.json`);
    shardCache.set(n, shard);
  }
  return shard[handle];
}

/** Route params arrive percent-encoded for non-Latin handles. */
export function decodeHandle(raw: string): string {
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

export function formatPrice(n: number | null): string {
  return n == null ? "" : `${n.toFixed(2)} د.إ.`;
}

export function salePercent(price: number | null, compareAt: number | null): number | null {
  if (price == null || compareAt == null || compareAt <= price) return null;
  return Math.round(((compareAt - price) / compareAt) * 100);
}

export function productHref(handle: string): string {
  return `/products/${encodeURIComponent(handle)}`;
}

/** Card -> the shape the home page's ProductCard already renders. */
export function toProduct(c: Card): Product {
  return {
    title: c.t,
    href: productHref(c.h),
    handle: c.h,
    vendor: c.v,
    image: c.i,
    hoverImage: c.i2,
    price: formatPrice(c.p),
    compareAt: c.c != null && c.p != null && c.c > c.p ? formatPrice(c.c) : null,
    salePercent: salePercent(c.p, c.c),
    rating: c.r ?? null,
    reviews: c.n ?? 0,
    available: c.a,
  };
}

/* ------------------------------------------------------------------ listing: filter, sort, page */

/** Animal filter, mapped from the store's English product tags. */
export const ANIMALS: { tag: string; label: string }[] = [
  { tag: "cat", label: "قطط" },
  { tag: "dog", label: "كلاب" },
  { tag: "equine", label: "خيول" },
  { tag: "camel", label: "إبل" },
  { tag: "falcon", label: "صقور" },
  { tag: "pigeon", label: "حمام" },
  { tag: "bird", label: "طيور" },
  { tag: "poultry", label: "دواجن" },
  { tag: "small pets", label: "حيوانات أليفة صغيرة" },
  { tag: "rodent", label: "قوارض" },
  { tag: "reptile", label: "زواحف" },
  { tag: "aquatic", label: "أسماك" },
];

export const SORTS = [
  { value: "featured", label: "متميز" },
  { value: "best", label: "الأكثر مبيعاً" },
  { value: "az", label: "أبجدياً، أ-ي" },
  { value: "za", label: "أبجدياً، ي-أ" },
  { value: "price-asc", label: "السعر، من الأقل للأعلى" },
  { value: "price-desc", label: "السعر، من الأعلى للأقل" },
] as const;
export type SortValue = (typeof SORTS)[number]["value"];

export interface ListQuery {
  sort: SortValue;
  inStock: boolean;
  animal: string | null;
  vendor: string | null;
  /** Price range in dirhams. */
  min: number | null;
  max: number | null;
  page: number;
}

export function parseListQuery(sp: Record<string, string | string[] | undefined>): ListQuery {
  const one = (k: string) => {
    const v = sp[k];
    return Array.isArray(v) ? v[0] : v;
  };
  const amount = (v: string | undefined) => {
    const n = v ? Number(v) : NaN;
    return Number.isFinite(n) && n >= 0 ? n : null;
  };
  const sort = (SORTS.find((s) => s.value === one("sort"))?.value ?? "featured") as SortValue;
  const page = Math.max(1, parseInt(one("page") ?? "1", 10) || 1);
  return {
    sort,
    inStock: one("stock") === "1",
    animal: ANIMALS.some((a) => a.tag === one("animal")) ? one("animal")! : null,
    vendor: one("vendor") || null,
    min: amount(one("min")),
    max: amount(one("max")),
    page,
  };
}

export interface ListResult {
  items: Card[];
  total: number;
  pages: number;
  page: number;
  facets: {
    inStock: number;
    animals: { tag: string; label: string; count: number }[];
    vendors: { name: string; count: number }[];
  };
}

export function listCards(all: Card[], q: ListQuery): ListResult {
  const base =
    q.min == null && q.max == null
      ? all
      : all.filter((c) => c.p != null && c.p >= (q.min ?? 0) && c.p <= (q.max ?? Number.POSITIVE_INFINITY));
  // facets are counted on the base set minus the facet's own filter, like Shopify's storefront filters
  const byStock = (c: Card) => !q.inStock || c.a;
  const byAnimal = (c: Card) => !q.animal || c.g.includes(q.animal);
  const byVendor = (c: Card) => !q.vendor || c.v === q.vendor;

  const animals = ANIMALS.map((a) => ({
    ...a,
    count: base.filter((c) => byStock(c) && byVendor(c) && c.g.includes(a.tag)).length,
  })).filter((a) => a.count > 0);

  const vendorCounts = new Map<string, number>();
  for (const c of base) {
    if (byStock(c) && byAnimal(c) && c.v) vendorCounts.set(c.v, (vendorCounts.get(c.v) ?? 0) + 1);
  }
  const vendors = [...vendorCounts]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 80);

  const inStock = base.filter((c) => c.a && byAnimal(c) && byVendor(c)).length;

  let items = base.filter((c) => byStock(c) && byAnimal(c) && byVendor(c));
  const price = (c: Card) => c.p ?? Number.POSITIVE_INFINITY;
  switch (q.sort) {
    case "az":
      items = [...items].sort((a, b) => a.t.localeCompare(b.t, "ar"));
      break;
    case "za":
      items = [...items].sort((a, b) => b.t.localeCompare(a.t, "ar"));
      break;
    case "price-asc":
      items = [...items].sort((a, b) => price(a) - price(b));
      break;
    case "price-desc":
      items = [...items].sort((a, b) => (b.p ?? -1) - (a.p ?? -1));
      break;
    case "best":
      // no sales data in the public export: in-stock first, then the store's own order
      items = [...items].sort((a, b) => Number(b.a) - Number(a.a));
      break;
  }

  const total = items.length;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(q.page, pages);
  return {
    items: items.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    total,
    pages,
    page,
    facets: { inStock, animals, vendors },
  };
}

/** Products on sale now, biggest discount first. */
export function saleCards(cards: Card[]): Card[] {
  return cards
    .map((c) => ({ c, off: salePercent(c.p, c.c) ?? 0 }))
    .filter((x) => x.off > 0)
    .sort((a, b) => b.off - a.off)
    .map((x) => x.c);
}

/** Products of a collection, in the store's order. "all" lists the whole catalog. */
export function collectionCards(col: CollectionData | undefined, handle: string): Card[] {
  if (handle === "all") return getCards();
  if (!col) return [];
  return col.items.map(getCard).filter((c): c is Card => Boolean(c));
}

/* ------------------------------------------------------------------ search */

/** Fold Arabic spelling variants and diacritics so "اقراص" finds "أقراص". */
export function normalize(s: string): string {
  return s
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

/**
 * Most product names are English only, so Arabic search words also match their English terms.
 * Keys and values are already normalized (see normalize()).
 */
const SYNONYMS: Record<string, string[]> = {
  قطط: ["cat", "kitten", "feline"],
  قطه: ["cat", "kitten", "feline"],
  قط: ["cat", "kitten", "feline"],
  كلاب: ["dog", "puppy", "canine"],
  كلب: ["dog", "puppy", "canine"],
  خيول: ["horse", "equine"],
  خيل: ["horse", "equine"],
  حصان: ["horse", "equine"],
  ابل: ["camel"],
  جمل: ["camel"],
  صقور: ["falcon"],
  صقر: ["falcon"],
  حمام: ["pigeon"],
  طيور: ["bird", "parrot"],
  عصافير: ["bird"],
  دواجن: ["poultry", "chicken"],
  اسماك: ["fish", "aquatic", "aquarium"],
  سمك: ["fish", "aquatic"],
  زواحف: ["reptile", "turtle"],
  سلاحف: ["turtle", "tortoise"],
  قوارض: ["rodent", "hamster", "rabbit"],
  ارانب: ["rabbit"],
  اغنام: ["sheep", "livestock"],
  ابقار: ["cattle", "cow", "livestock"],
  طعام: ["food", "feed", "treat"],
  اكل: ["food", "feed"],
  جاف: ["dry"],
  رطب: ["wet"],
  مكافات: ["treat", "treats"],
  اقراص: ["tablet", "tablets", "tab", "chewable"],
  حبوب: ["tablet", "tablets", "capsule"],
  كبسولات: ["capsule", "capsules"],
  حقن: ["injection", "injectable", "inj"],
  حقنه: ["injection", "injectable", "inj"],
  شراب: ["syrup", "oral", "solution"],
  محلول: ["solution", "liquid"],
  بخاخ: ["spray"],
  مرهم: ["ointment", "cream"],
  كريم: ["cream"],
  قطره: ["drops", "drop"],
  قطرات: ["drops"],
  شامبو: ["shampoo"],
  طوق: ["collar"],
  مقود: ["leash", "lead"],
  حزام: ["harness"],
  رمل: ["litter", "sand"],
  لعبه: ["toy"],
  العاب: ["toy", "toys"],
  فيتامين: ["vitamin", "vitamins"],
  فيتامينات: ["vitamin", "vitamins", "supplement"],
  مكمل: ["supplement"],
  براغيث: ["flea", "fleas"],
  قراد: ["tick", "ticks"],
  ديدان: ["worm", "wormer", "dewormer"],
  مطهر: ["disinfectant", "antiseptic"],
  مضاد: ["anti"],
  مضادات: ["antibiotic"],
  حيوي: ["antibiotic"],
  اذن: ["ear"],
  عين: ["eye"],
  عيون: ["eye", "eyes"],
  اسنان: ["dental", "teeth", "tooth"],
  جلد: ["skin", "derm"],
  مفاصل: ["joint", "joints"],
  قفص: ["cage", "carrier"],
  سرير: ["bed"],
};

let searchIndex: { card: Card; text: string; title: string }[] | null = null;

export function searchCards(query: string): Card[] {
  const words = normalize(query).split(" ").filter(Boolean);
  if (!words.length) return [];
  if (!searchIndex) {
    const extra = readJson<Record<string, string>>("search.json");
    searchIndex = getCards().map((card) => {
      const title = normalize(`${card.t} ${card.te ?? ""}`);
      return {
        card,
        title,
        text: `${title} ${normalize([card.v, card.h.replace(/-/g, " "), card.g.join(" "), extra[card.h] ?? ""].join(" "))}`,
      };
    });
  }
  // each word matches itself, its form without a prefix (ال، لل، بال، وال، فال), or an English equivalent
  const alts = words.map((w) => {
    const prefix = ["وال", "بال", "فال", "كال", "لل", "ال"].find((p) => w.startsWith(p) && w.length - p.length >= 2);
    const base = prefix ? w.slice(prefix.length) : w;
    return [...new Set([w, base, ...(SYNONYMS[w] ?? []), ...(SYNONYMS[base] ?? [])])];
  });
  const hits = (text: string) => alts.every((a) => a.some((w) => text.includes(w)));
  return searchIndex
    .filter((e) => hits(e.text))
    .sort((a, b) => Number(hits(b.title)) - Number(hits(a.title)) || Number(b.card.a) - Number(a.card.a))
    .map((e) => e.card);
}

/** A few products to suggest beside a product: same first collection, else same vendor. */
export function relatedCards(p: ProductDetail, limit = 12): Card[] {
  const out: Card[] = [];
  const seen = new Set([p.handle]);
  const add = (c: Card | undefined) => {
    if (c && !seen.has(c.h) && c.a) {
      seen.add(c.h);
      out.push(c);
    }
  };
  for (const h of p.collections.slice(0, 2)) {
    for (const x of getCollection(h)?.items ?? []) {
      add(getCard(x));
      if (out.length >= limit) return out;
    }
  }
  for (const c of getCards()) {
    if (c.v === p.vendor) add(c);
    if (out.length >= limit) break;
  }
  return out;
}
