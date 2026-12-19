import { getLocale } from "@/i18n/server";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { WhatsAppIcon } from "@/components/store/icons";
import { PageHeading } from "@/components/store/Listing";
import { ProductSection, WhatsAppCta } from "@/components/store/Sections";
import s from "@/components/store/content-page.module.css";
import { ASK_ABOUT_PRODUCT, LINKS, SOCIAL_KEYS, whatsappUrl } from "@/domain/contacts";
import type { Locale } from "@/domain/locale";
import { translator } from "@/i18n/translate";
import { textToHtml } from "@/domain/rich-text";
import { type Card, decodeHandle, toProduct } from "@/lib/catalog";
import { siteContent } from "@/lib/site-content";
import { getDb } from "@/server/db";
import { cardsOf } from "@/server/live-catalog";
import { getText, originalText } from "@/server/texts";
import { storeInfo } from "../../../_lib/store-info";

export const dynamic = "force-dynamic"; // the merchant can change the questions

type Props = { params: Promise<{ slug: string }> };
const TITLES: Record<string, string> = { contact: "اتصل بنا", "الأسئلة-الشائعة": "الأسئلة الشائعة" };
const guide = (slug: string, locale: Locale) =>
  Object.hasOwn(siteContent(locale).guides, slug) ? siteContent(locale).guides[slug] : undefined;
const titleOf = (slug: string, locale: Locale) =>
  Object.hasOwn(TITLES, slug) ? translator(locale)(TITLES[slug]) : guide(slug, locale)?.title;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const title = titleOf(decodeHandle((await params).slug), await getLocale());
  return title ? { title } : {};
}

async function Contact() {
  const { contacts: c } = await storeInfo();
  const t = translator(await getLocale());
  const chat = whatsappUrl(c, t(ASK_ABOUT_PRODUCT));
  const rows = [
    c.phone && { label: t("الهاتف"), value: <bdi dir="ltr">{c.phone}</bdi>, href: `tel:${c.phone}` },
    c.email && { label: t("البريد الإلكتروني"), value: c.email, href: `mailto:${c.email}` },
    c.address && { label: t("العنوان"), value: c.address },
    c.hours && { label: t("ساعات العمل"), value: c.hours },
    ...SOCIAL_KEYS.map((k) => c[k] && { label: t(LINKS[k].label), value: t("افتح الصفحة"), href: c[k] }),
  ].filter((r) => r !== "");
  if (!chat && !rows.length)
    return <p className={`sv-container ${s.text}`}>{t("نجهّز قنوات التواصل، وستظهر هنا قريباً.")}</p>;
  return (
    <div className={`sv-container ${s.contact}`}>
      {chat && (
        <a className={s.whatsapp} href={chat} target="_blank" rel="noopener">
          <WhatsAppIcon />
          {t("راسلنا على واتساب")}
        </a>
      )}
      <dl>
        {rows.map((r) => (
          <div key={r.label}>
            <dt>{r.label}</dt>
            <dd>{r.href ? <a href={r.href}>{r.value}</a> : r.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** One question per heading; the text below it is its answer. */
async function Questions() {
  const locale = await getLocale();
  const body =
    locale === "en"
      ? originalText("faq", locale)
      : await getDb()
          .then((db) => getText(db, "faq"))
          .then((saved) => saved.body)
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
  const locale = await getLocale();
  const t = translator(locale);
  const cards = new Map(
    (await cardsOf(sections.flatMap((x) => x.products))).map((c) => [c.h, c]),
  );
  return (
    <>
      {sections.map((x) => (
        <div key={x.title}>
          <ProductSection
            heading={x.title}
            items={x.products.map((h) => cards.get(h)).filter((c): c is Card => Boolean(c?.a)).map((c) => toProduct(c, locale))}
          />
          <div className={`sv-container ${s.guideText}`}>{x.text.map((line) => <p key={line}>{line}</p>)}</div>
        </div>
      ))}
      <WhatsAppCta href={whatsappUrl((await storeInfo()).contacts, t(ASK_ABOUT_PRODUCT))} />
    </>
  );
}

export default async function InfoPage({ params }: Props) {
  const slug = decodeHandle((await params).slug);
  const locale = await getLocale();
  const title = titleOf(slug, locale);
  if (!title) notFound();
  const g = guide(slug, locale);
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
