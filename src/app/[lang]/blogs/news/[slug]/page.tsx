import { getLocale } from "@/i18n/server";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeading } from "@/components/store/Listing";
import s from "@/components/store/content-page.module.css";
import { translator } from "@/i18n/translate";
import { decodeHandle } from "@/lib/catalog";
import { siteContent } from "@/lib/site-content";

type Props = { params: Promise<{ slug: string }> };
const load = async (params: Props["params"]) => {
  const slug = decodeHandle((await params).slug);
  return siteContent(await getLocale()).articles.find((a) => a.slug === slug);
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const a = await load(params);
  return a ? { title: a.title, description: a.excerpt, openGraph: a.image ? { images: [a.image] } : undefined } : {};
}

export default async function ArticlePage({ params }: Props) {
  const a = await load(params);
  if (!a) notFound();
  const t = translator(await getLocale());
  return (
    <>
      <PageHeading title={a.title} crumbs={[{ title: t("المقالات"), href: "/blogs/news" }, { title: a.title }]} />
      <div className={`sv-container ${s.text}`}>
        <small>{a.date}</small>
        {/* cleaned by scripts/build_content.py: no scripts, styles or event handlers */}
        <div dangerouslySetInnerHTML={{ __html: a.html }} />
      </div>
    </>
  );
}
