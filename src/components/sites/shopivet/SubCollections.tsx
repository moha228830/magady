import Link from "next/link";
import { getCollection } from "@/lib/catalog";
import { CatalogImage } from "./CatalogImage";
import { content, type Link as NavLink, type MenuNode } from "./content";
import s from "./listing.module.css";

/** The two groups the source shows chips for although its menu does not nest them. */
const GROUPS: Record<string, [title: string, handle: string][]> = {
  food: [
    ["طعام القطط", "طعام-ومكافئات-القطط"],
    ["طعام الكلاب", "dog-food-treats"],
    ["طعام الطيور", "dry-food-for-bird"],
    ["طعام الأسماك", "freshwater-fish-food"],
    ["طعام الحيوانات الأليفة الصغيرة", "small-pet-food"],
    ["طعام الزواحف والسلاحف", "reptile-food"],
    ["طعام الخيول", "horse-food"],
    ["طعام الحيوانات البرية", "exotic-pet-food"],
  ],
  "animal-health-products": [
    ["الأدوية", "veterinary-medicines"],
    ["فيتامينات وأملاح", "vitamins-and-salts"],
    ["الأدوات", "veterinary-instruments"],
    ["شامبو وجيل", "shampoo-and-gel"],
  ],
};
const MENU = [...content.header.animals, ...content.header.nav];
const handleOf = (href: string) => decodeURIComponent(href.match(/^\/collections\/([^/?#]+)$/)?.[1] ?? "");

/** The menu entry a collection belongs to: itself when it has children, else its parent. */
function groupOf(handle: string, nodes: MenuNode[], parent?: MenuNode): MenuNode | undefined {
  for (const n of nodes) {
    if (handleOf(n.href) === handle) return n.children?.length ? n : parent;
    const found = n.children && groupOf(handle, n.children, n);
    if (found) return found;
  }
}

function chipsOf(handle: string): { all: NavLink; links: NavLink[] } | null {
  const parent = Object.keys(GROUPS).find((g) => g === handle || GROUPS[g].some(([, h]) => h === handle));
  const node = groupOf(handle, MENU);
  if (node?.children?.length) return { all: node, links: node.children };
  if (!parent) return null;
  const to = (title: string, h: string) => ({ title, href: `/collections/${encodeURIComponent(h)}` });
  return { all: to("الكل", parent), links: GROUPS[parent].filter(([, h]) => getCollection(h)).map(([t, h]) => to(t, h)) };
}

type Extra = { handle: string; title: string; image: string | null };

/** `more`: collections the menu does not know, shown when this one has no chips of its own. */
export function SubCollections({ handle, more }: { handle: string; more: Extra[] }) {
  const to = (h: string, title: string) => ({ title, href: `/collections/${encodeURIComponent(h)}` });
  const chips = chipsOf(handle) ?? (more.length ? { all: to(handle, ""), links: more.map((c) => to(c.handle, c.title)) } : null);
  if (!chips) return null;
  return (
    <nav className={`sv-container ${s.subs}`} aria-label="الأقسام الفرعية">
      {[{ ...chips.all, title: "الكل" }, ...chips.links].map((l) => {
        const h = handleOf(l.href);
        const image = (more.find((c) => c.handle === h) ?? getCollection(h))?.image;
        return (
          <Link key={l.href} href={l.href} aria-current={h === handle ? "page" : undefined}>
            {image ? <CatalogImage src={image} size={40} /> : <span className={s.subNoImg} />}
            {l.title}
          </Link>
        );
      })}
    </nav>
  );
}
