import { getLocale } from "@/i18n/server";
import { contentFor, type ProductSection as SectionData } from "@/components/store/content";
import { Hero } from "@/components/store/Hero";
import {
  AnimalTiles,
  Blog,
  Brands,
  HealthGrid,
  ProductSection,
  Rescuers,
  TrustStrip,
  WhatsAppCta,
  WhyUs,
} from "@/components/store/Sections";
import { ASK_ABOUT_PRODUCT, whatsappUrl } from "@/domain/contacts";
import { translator } from "@/i18n/translate";
import { salePercent, toProduct, type Card } from "@/lib/catalog";
import { cardsOf, collectionCards } from "@/server/live-catalog";
import { storeInfo } from "../_lib/store-info";

export const dynamic = "force-dynamic"; // prices and stock change without a new build

/** The store's hand-picked products that can be ordered now, topped up from the section's collection. */
async function fill(section: SectionData, size: number): Promise<Card[]> {
  const handle = decodeURIComponent(section.viewAll?.href.split("/").pop() ?? "");
  const picked = await cardsOf(section.handles);
  const seen = new Set(picked.map((c) => c.h));
  const cards = [...picked, ...(await collectionCards(handle)).filter((c) => !seen.has(c.h))];
  return cards.filter((c) => c.a && c.i).slice(0, size);
}

export default async function Home() {
  const locale = await getLocale();
  const content = contentFor(locale);
  const t = translator(locale);
  const [info, onSale, dogFood, catFood, horseHealth] = await Promise.all([
    storeInfo(),
    collectionCards("discounts"),
    fill(content.dogFood, 10),
    fill(content.catFood, 10),
    fill(content.horseHealth, 10),
  ]);
  const deals = onSale.filter((c) => c.a);
  const products = (section: SectionData, cards: Card[]) => (
    <ProductSection heading={section.heading} items={cards.map((c) => toProduct(c, locale))} more={section.viewAll} />
  );
  return (
    <>
      <Hero off={deals.length ? salePercent(deals[0].p, deals[0].c) : null} />
      <TrustStrip chat={info.contacts.whatsapp !== ""} />
      <AnimalTiles />
      {products(content.deals, deals.slice(0, 12))}
      <HealthGrid />
      {products(content.dogFood, dogFood)}
      {products(content.catFood, catFood)}
      <Rescuers />
      {products(content.horseHealth, horseHealth)}
      <WhatsAppCta href={whatsappUrl(info.contacts, t(ASK_ABOUT_PRODUCT))} />
      <Brands />
      <Blog />
      <WhyUs />
    </>
  );
}
