import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EMAIL, WHATSAPP_URL } from "@/components/sites/shopivet/content";
import { WhatsAppIcon } from "@/components/sites/shopivet/icons";
import { PageHeading } from "@/components/sites/shopivet/Listing";
import { ProductSection, WhatsAppCta } from "@/components/sites/shopivet/Sections";
import s from "@/components/sites/shopivet/content-page.module.css";
import { type Card, decodeHandle, getCard, toProduct } from "@/lib/catalog";
import { siteContent } from "@/lib/site-content";
import { FAQ } from "@/lib/store-texts";
import { withLive } from "@/server/live-catalog";

type Props = { params: Promise<{ slug: string }> };
const TITLES: Record<string, string> = { contact: "اتصل بنا", "الأسئلة-الشائعة": "الأسئلة الشائعة" };
const guide = (slug: string) => (Object.hasOwn(siteContent().guides, slug) ? siteContent().guides[slug] : undefined);
const titleOf = (slug: string) => (Object.hasOwn(TITLES, slug) ? TITLES[slug] : guide(slug)?.title);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const title = titleOf(decodeHandle((await params).slug));
  return title ? { title } : {};
}

function Contact() {
  return (
    <div className={`sv-container ${s.text}`}>
      <p>للاستفسار عن المنتجات أو طلبك، راسلنا على واتساب أو تواصل معنا مباشرة. نرد يومياً من 9 صباحاً حتى 9 مساءً.</p>
      <a className={s.whatsapp} href={WHATSAPP_URL} target="_blank" rel="noopener">
        <WhatsAppIcon />
        راسلنا على واتساب
      </a>
      <p>
        الهاتف: <a href="tel:+971502907064"><bdi dir="ltr">+971 50 290 7064</bdi></a>
      </p>
      <p>
        البريد: <a href={`mailto:${EMAIL}`}>{EMAIL}</a>
      </p>
      <p>العنوان: الشارقة، الإمارات العربية المتحدة</p>
    </div>
  );
}

async function Guide({ sections }: { sections: { title: string; text: string[]; products: string[] }[] }) {
  const cards = new Map(
    (await withLive(sections.flatMap((x) => x.products).map(getCard).filter((c): c is Card => Boolean(c)))).map((c) => [c.h, c]),
  );
  return (
    <>
      {sections.map((x) => (
        <div key={x.title}>
          <ProductSection
            data={{ heading: x.title, viewAll: null, items: x.products.map((h) => cards.get(h)).filter((c): c is Card => Boolean(c?.a)).map(toProduct) }}
          />
          <div className={`sv-container ${s.guideText}`}>{x.text.map((t) => <p key={t}>{t}</p>)}</div>
        </div>
      ))}
      <WhatsAppCta />
    </>
  );
}

export default async function InfoPage({ params }: Props) {
  const slug = decodeHandle((await params).slug);
  const title = titleOf(slug);
  if (!title) notFound();
  const g = guide(slug);
  return (
    <>
      <PageHeading title={title} crumbs={[{ title }]} />
      {g ? (
        <Guide sections={g.sections} />
      ) : slug === "contact" ? (
        <Contact />
      ) : (
        <div className={`sv-container ${s.text}`}>
          {FAQ.map(([q, a]) => (
            <details key={q}>
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      )}
    </>
  );
}
