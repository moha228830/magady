import { normalizeSpaces } from "./numbers.ts";

/** What the merchant writes about a product. Price, stock and visibility are kept apart: they have their own rules. */
export interface ProductContent {
  title: string;
  sku: string;
  vendor: string;
  html: string;
  /** Addresses of pictures; the first one is the main picture. */
  images: string[];
  tags: string[];
  collections: string[];
}
export const MAX_IMAGES = 10;
export const MAX_DESCRIPTION = 20_000;
const MAX_LIST = 200;

/** The first problem, ready to show, or null. */
export function productProblem(p: ProductContent): string | null {
  if (p.title.length < 3 || p.title.length > 250) return "اكتب اسم المنتج (من 3 إلى 250 حرفاً).";
  if (p.sku.length > 100) return "رمز SKU طويل جداً.";
  if (p.vendor.length > 100) return "اسم العلامة التجارية طويل جداً.";
  if (p.images.length > MAX_IMAGES) return `أقصى عدد للصور هو ${MAX_IMAGES}.`;
  if (p.collections.length > MAX_LIST || p.tags.length > MAX_LIST) return "اخترت أقساماً كثيرة جداً.";
  return null;
}

/** Addresses the dashboard or the store already uses. */
const RESERVED = ["new", "export", "all", "discounts"];

/** "Royal Canin 2kg" → "royal-canin-2kg". Arabic letters stay. */
export function slugify(title: string): string {
  const slug = normalizeSpaces(title)
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .slice(0, 80)
    .replace(/^-+|-+$/g, "");
  return !slug || RESERVED.includes(slug) ? `${slug || "item"}-1` : slug;
}
