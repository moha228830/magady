import type { Locale } from "@/domain/locale";
import arabic from "./content.json";
import english from "./content.en.json";
import empty from "./empty-collections.json";

export interface Link {
  title: string;
  href: string;
}
export interface MenuNode extends Link {
  children?: MenuNode[];
  icon?: string | null;
}
export interface Tile extends Link {
  image: string | null;
}
export interface ProductSection {
  heading: string;
  /** Hand-picked products, by address. */
  handles: string[];
  viewAll: Link | null;
}
export interface Article {
  title: string;
  href: string;
  date: string;
  datetime: string;
  excerpt: string;
  image: string | null;
}
export interface Rescue {
  pill: string;
  heading: string;
  body: string;
  points: string[];
  cta: Link;
  image: string;
  imageAlt: string;
}
export interface SiteContent {
  header: { animals: MenuNode[]; nav: MenuNode[] };
  animals: { heading: string; items: Tile[] };
  health: { heading: string; sub: string; all: Link; items: Tile[] };
  deals: ProductSection;
  dogFood: ProductSection;
  catFood: ProductSection;
  rescue: Rescue;
  horseHealth: ProductSection;
  brands: { heading: string; items: Tile[] };
  blog: { heading: string; items: Article[] };
  footer: { columns: { title: string; links: Link[] }[] };
}

/** Pages that depend on customer accounts, which this store does not have. */
const NO_PAGE = ["/pages/joy-loyalty-page", "/pages/delete-account"];
const hidden = new Set([...NO_PAGE, ...empty.map((h) => `/collections/${encodeURIComponent(h)}`)]);
const works = (l: Link) => !hidden.has(l.href) && !hidden.has(encodeURI(decodeURI(l.href)));
/** Leaves out links to collections that have no products yet (written by scripts/build_site_data.py). */
const prune = (nodes: MenuNode[]): MenuNode[] =>
  nodes.filter(works).map((n) => (n.children ? { ...n, children: prune(n.children) } : n));

function prepare(raw: unknown): SiteContent {
  const source = raw as SiteContent;
  return {
    ...source,
    header: { ...source.header, animals: prune(source.header.animals), nav: prune(source.header.nav) },
    animals: { ...source.animals, items: source.animals.items.filter(works) },
    health: { ...source.health, items: source.health.items.filter(works) },
    brands: { ...source.brands, items: source.brands.items.filter(works) },
    footer: { columns: source.footer.columns.map((c) => ({ ...c, links: c.links.filter(works) })) },
  };
}

const CONTENT: Record<Locale, SiteContent> = { ar: prepare(arabic), en: prepare(english) };
export const contentFor = (locale: Locale): SiteContent => CONTENT[locale];
