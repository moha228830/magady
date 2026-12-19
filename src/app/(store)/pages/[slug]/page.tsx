import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EMAIL, WHATSAPP_URL } from "@/components/sites/shopivet/content";
import { WhatsAppIcon } from "@/components/sites/shopivet/icons";
import { PageHeading } from "@/components/sites/shopivet/Listing";
import { ProductSection, WhatsAppCta } from "@/components/sites/shopivet/Sections";
import s from "@/components/sites/shopivet/content-page.module.css";
import { textToHtml } from "@/domain/rich-text";
import { type Card, decodeHandle, toProduct } from "@/lib/catalog";
import { siteContent } from "@/lib/site-content";
import { getDb } from "@/server/db";
import { cardsOf } from "@/server/live-catalog";
import { getText, originalText } from "@/server/texts";

export const dynamic = "force-dynamic"; // the merchant can change the questions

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

/** One question per heading; the text below it is its answer. */
async function Questions() {
  const body = await getDb()
    .then((db) => getText(db, "faq"))
    .then((t) => t.body)
    .catch(() => originalText("faq"));
  const [, ...parts] = `\n${body.replace(/\r/g, "")}`.split(/\n#+\s+/);
  return (
    <div className={`sv-container ${s.text}`}>
      {parts.map((part, i) => {
        const [question, ...answer] = part.split("\n");
        return (
          <details key={i}>
            <summary>{question}</summary>
            <div dangerouslySetInnerHTML={{ __html: textToHtml(answer.join("\n")) }} />
          </details>
        );
      })}
    </div>
  );
}

async function Guide({ sections }: { sections: { title: string; text: string[]; products: string[] }[] }) {
  const cards = new Map(
    (await cardsOf(sections.flatMap((x) => x.products))).map((c) => [c.h, c]),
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
        <Questions />
      )}
    </>
  );
}
