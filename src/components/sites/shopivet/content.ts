import raw from "./content.json";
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
export interface ProductSection {
  heading: string;
  items: Product[];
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
export interface SiteContent {
  header: { logo: string; flag: string | null; animals: MenuNode[]; nav: MenuNode[] };
  animals: { heading: string; items: Tile[] };
  health: { heading: string; sub: string; all: Link; items: Tile[] };
  deals: ProductSection;
  dogFood: ProductSection;
  catFood: ProductSection;
  horseHealth: ProductSection;
  brands: { heading: string; items: Tile[] };
  blog: { heading: string; items: Article[] };
  footer: {
    columns: { title: string; links: Link[] }[];
    social: { name: string; href: string }[];
    apps: { href: string; image: string | null }[];
    images: (string | null)[];
    about: string;
    copyright: string;
  };
}

/** Pages that depend on customer accounts, which this store does not have. */
const NO_PAGE = ["/pages/animal-rescuers", "/pages/joy-loyalty-page", "/pages/delete-account"];
const hidden = new Set([...NO_PAGE, ...empty.map((h) => `/collections/${encodeURIComponent(h)}`)]);
const works = (l: Link) => !hidden.has(l.href) && !hidden.has(encodeURI(decodeURI(l.href)));
/** Leaves out links to collections that have no products yet (written by scripts/build_site_data.py). */
const prune = (nodes: MenuNode[]): MenuNode[] =>
  nodes.filter(works).map((n) => (n.children ? { ...n, children: prune(n.children) } : n));

const source = raw as unknown as SiteContent;
export const content: SiteContent = {
  ...source,
  header: { ...source.header, animals: prune(source.header.animals), nav: prune(source.header.nav) },
  animals: { ...source.animals, items: source.animals.items.filter(works) },
  health: { ...source.health, items: source.health.items.filter(works) },
  brands: { ...source.brands, items: source.brands.items.filter(works) },
  footer: { ...source.footer, columns: source.footer.columns.map((c) => ({ ...c, links: c.links.filter(works) })) },
};

export const WHATSAPP_URL =
  "https://wa.me/971502907064?text=%D9%85%D8%B1%D8%AD%D8%A8%D8%A7%D9%8B+%D8%B4%D9%88%D8%A8%D9%8A%D9%81%D9%8A%D8%AA%D8%8C+%D9%84%D8%AF%D9%8A+%D8%A7%D8%B3%D8%AA%D9%81%D8%B3%D8%A7%D8%B1+%D8%B9%D9%86+%D9%85%D9%86%D8%AA%D8%AC.";
export const PHONE = "00971502907064";
export const EMAIL = "info@shopivet.com";
