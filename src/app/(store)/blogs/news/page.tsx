import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { PageHeading } from "@/components/sites/shopivet/Listing";
import s from "@/components/sites/shopivet/content-page.module.css";
import { siteContent } from "@/lib/site-content";

export const metadata: Metadata = { title: "المقالات" };

export default function ArticlesPage() {
  return (
    <>
      <PageHeading title="المقالات" crumbs={[{ title: "المقالات" }]} />
      <div className={`sv-container ${s.articles}`}>
        {siteContent().articles.map((a) => (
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
