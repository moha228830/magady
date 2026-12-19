import { getLocale } from "@/i18n/server";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeading } from "@/components/store/Listing";
import s from "@/components/store/content-page.module.css";
import { translator } from "@/i18n/translate";
import { textToHtml } from "@/domain/rich-text";
import { getDb } from "@/server/db";
import { getText, isTextSlug, originalText, TEXT_TITLES } from "@/server/texts";

export const dynamic = "force-dynamic"; // the merchant can change these texts

type Props = { params: Promise<{ slug: string }> };
const load = async (params: Props["params"]) => {
  const { slug } = await params;
  if (slug === "faq" || !isTextSlug(slug)) return null;
  const locale = await getLocale();
  return { slug, locale, title: translator(locale)(TEXT_TITLES[slug]) };
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await load(params);
  return p ? { title: p.title } : {};
}

export default async function PolicyPage({ params }: Props) {
  const p = await load(params);
  if (!p) notFound();
  const body =
    p.locale === "en"
      ? originalText(p.slug, p.locale)
      : await getDb()
          .then((db) => getText(db, p.slug))
          .then((t) => t.body)
          .catch(() => originalText(p.slug));
  return (
    <>
      <PageHeading title={p.title} crumbs={[{ title: p.title }]} />
      <div className={`sv-container ${s.text}`} dangerouslySetInnerHTML={{ __html: textToHtml(body) }} />
    </>
  );
}
