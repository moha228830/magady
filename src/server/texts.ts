import { DEFAULT_LOCALE, type Locale } from "../domain/locale.ts";
import { siteContent } from "../lib/site-content.ts";
import { FAQ, FAQ_EN, PRIVACY, PRIVACY_EN } from "../lib/store-texts.ts";
import type { Db } from "./db.ts";

/** Store pages whose text the merchant can change. The text has the form described in src/domain/rich-text.ts. */
export const TEXT_TITLES = {
  "shipping-policy": "سياسة الشحن",
  "refund-policy": "سياسة الارجاع",
  "terms-of-service": "الشروط والأحكام",
  "privacy-policy": "سياسة الخصوصية",
  faq: "الأسئلة الشائعة",
} as const;
export type TextSlug = keyof typeof TEXT_TITLES;
export const isTextSlug = (v: unknown): v is TextSlug => typeof v === "string" && Object.hasOwn(TEXT_TITLES, v);
export const MAX_TEXT = 60_000;

/** The text the store came with. The merchant edits the Arabic one; English always shows the original. */
export function originalText(slug: TextSlug, locale: Locale = DEFAULT_LOCALE): string {
  const en = locale === "en";
  if (slug === "faq") return (en ? FAQ_EN : FAQ).map(([q, a]) => `## ${q}\n${a}`).join("\n\n");
  const page = slug === "privacy-policy" ? (en ? PRIVACY_EN : PRIVACY) : siteContent(locale).policies[slug];
  return page.blocks.map((b) => (b.h ? `\n## ${b.t}` : b.t)).join("\n").trim();
}

/** `changed` is null while the original is shown. */
export async function getText(db: Db, slug: TextSlug): Promise<{ body: string; changed: Date | null }> {
  const [r] = await db.query<{ body: string; updated_at: Date }>("SELECT body, updated_at FROM texts WHERE slug = $1", [slug]);
  return r ? { body: r.body, changed: r.updated_at } : { body: originalText(slug), changed: null };
}

/** An empty text brings the original back. */
export async function saveText(db: Db, slug: TextSlug, body: string) {
  if (!body.trim()) await db.query("DELETE FROM texts WHERE slug = $1", [slug]);
  else
    await db.query(
      "INSERT INTO texts (slug, body) VALUES ($1, $2) ON CONFLICT (slug) DO UPDATE SET body = EXCLUDED.body, updated_at = now()",
      [slug, body],
    );
}
