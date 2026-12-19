import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeading } from "@/components/sites/shopivet/Listing";
import s from "@/components/sites/shopivet/content-page.module.css";
import { siteContent } from "@/lib/site-content";
import { PRIVACY } from "@/lib/store-texts";

type Props = { params: Promise<{ slug: string }> };
const load = async (params: Props["params"]) => {
  const { slug } = await params;
  if (slug === "privacy-policy") return PRIVACY;
  const all = siteContent().policies;
  return Object.hasOwn(all, slug) ? all[slug] : undefined;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await load(params);
  return p ? { title: p.title } : {};
}

export default async function PolicyPage({ params }: Props) {
  const p = await load(params);
  if (!p) notFound();
  return (
    <>
      <PageHeading title={p.title} crumbs={[{ title: p.title }]} />
      <div className={`sv-container ${s.text}`}>{p.blocks.map((b, i) => (b.h ? <h2 key={i}>{b.t}</h2> : <p key={i}>{b.t}</p>))}</div>
    </>
  );
}
