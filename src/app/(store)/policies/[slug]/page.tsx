import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeading } from "@/components/sites/shopivet/Listing";
import s from "@/components/sites/shopivet/content-page.module.css";
import { textToHtml } from "@/domain/rich-text";
import { getDb } from "@/server/db";
import { getText, isTextSlug, originalText, TEXT_TITLES } from "@/server/texts";

export const dynamic = "force-dynamic"; // the merchant can change these texts

type Props = { params: Promise<{ slug: string }> };
const load = async (params: Props["params"]) => {
  const { slug } = await params;
  return slug !== "faq" && isTextSlug(slug) ? { slug, title: TEXT_TITLES[slug] } : null;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await load(params);
  return p ? { title: p.title } : {};
}

export default async function PolicyPage({ params }: Props) {
  const p = await load(params);
  if (!p) notFound();
  const body = await getDb()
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
