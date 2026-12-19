/** Articles, guides and policies saved from the store (data/content.json, built by scripts/build_content.py). */
import { DEFAULT_LOCALE, type Locale } from "../domain/locale.ts";
import { readDataFile } from "./data-files.ts";

export interface FullArticle {
  slug: string;
  title: string;
  date: string;
  excerpt: string;
  image: string | null;
  html: string;
}
interface SiteContentFile {
  articles: FullArticle[];
  policies: Record<string, { title: string; blocks: { h: boolean; t: string }[] }>;
  guides: Record<string, { title: string; sections: { title: string; text: string[]; products: string[] }[] }>;
}

const cache = new Map<Locale, SiteContentFile>();
export function siteContent(locale: Locale = DEFAULT_LOCALE): SiteContentFile {
  let content = cache.get(locale);
  if (!content) {
    content = readDataFile<SiteContentFile>(locale === "en" ? "en/content.json" : "content.json");
    cache.set(locale, content);
  }
  return content;
}
