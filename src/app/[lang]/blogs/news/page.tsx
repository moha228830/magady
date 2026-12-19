import { getLocale } from "@/i18n/server";
import type { Metadata } from "next";
import Image from "next/image";
import { Link } from "@/i18n/client";
import { PageHeading } from "@/components/store/Listing";
import s from "@/components/store/content-page.module.css";
import { translator } from "@/i18n/translate";
import { siteContent } from "@/lib/site-content";

export async function generateMetadata(): Promise<Metadata> {
  return { title: translator(await getLocale())("المقالات") };
}

export default async function ArticlesPage() {
  const locale = await getLocale();
  const t = translator(locale);
  return (
    <>
      <PageHeading title={t("المقالات")} crumbs={[{ title: t("المقالات") }]} />
      <div className={`sv-container ${s.articles}`}>
        {siteContent(locale).articles.map((a) => (
          <article key={a.slug}>
            <Link href={`/blogs/news/${a.slug}`}>
              {a.image && <Image src={a.image} alt="" width={400} height={400} />}
              <h2>{a.title}</h2>
            </Link>
            <small>{a.date}</small>
            <p>{a.excerpt}</p>
          </article>
        ))}
      </div>
    </>
  );
}
