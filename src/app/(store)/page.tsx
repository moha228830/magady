import { content } from "@/components/sites/shopivet/content";
import { Hero } from "@/components/sites/shopivet/Hero";
import {
  AnimalTiles,
  Blog,
  Brands,
  DEALS_LAYOUT,
  HealthGrid,
  ProductSection,
  Rescuers,
  TrustStrip,
  WhatsAppCta,
  WhyShopivet,
} from "@/components/sites/shopivet/Sections";
import { type Card, getCard, getCards, getCollection, salePercent, saleCards, toProduct } from "@/lib/catalog";
import { withLive } from "@/server/live-catalog";

export const dynamic = "force-dynamic"; // prices and stock change without a new build

type Section = (typeof content)["dogFood"];

/** The store's hand-picked products that can be ordered now, topped up from the section's collection. */
async function fill(section: Section, size: number): Promise<Section> {
  const handle = decodeURIComponent(section.viewAll?.href.split("/").pop() ?? "");
  const picked = section.items.map((p) => p.handle);
  const pool = [...new Set([...picked, ...(getCollection(handle)?.items ?? []).slice(0, 200)])];
  const cards = await withLive(pool.map((h) => h && getCard(h)).filter((c): c is Card => Boolean(c)));
  return { ...section, items: cards.filter((c) => c.a && c.i).slice(0, size).map(toProduct) };
}

/** Clone of https://shopivet.com/ar-gcc (section order as on the source). */
export default async function Home() {
  const [all, dogFood, catFood, horseHealth] = await Promise.all([
    withLive(getCards()),
    fill(content.dogFood, 8),
    fill(content.catFood, 8),
    fill(content.horseHealth, 10),
  ]);
  const deals = saleCards(all).filter((c) => c.a);
  return (
    <>
      {deals.length > 0 && <Hero off={salePercent(deals[0].p, deals[0].c) ?? 0} />}
      <TrustStrip />
      <AnimalTiles />
      <HealthGrid />
      <ProductSection data={{ ...content.deals, items: deals.slice(0, 12).map(toProduct) }} layout={DEALS_LAYOUT} />
      <WhatsAppCta />
      <ProductSection data={dogFood} />
      <ProductSection data={catFood} />
      <Rescuers />
      <ProductSection data={horseHealth} />
      <Brands />
      <Blog />
      <WhyShopivet />
    </>
  );
}
