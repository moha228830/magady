/** Articles, guides and policies saved from the store (data/content.json, built by scripts/build_content.py). */
import { readFileSync } from "node:fs";
import path from "node:path";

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

let cache: SiteContentFile | null = null;
export function siteContent(): SiteContentFile {
  cache ??= JSON.parse(readFileSync(path.join(process.cwd(), "data", "content.json"), "utf8")) as SiteContentFile;
  return cache;
}
