import type { Metadata } from "next";
import Link from "next/link";
import { Listing, PageHeading } from "@/components/sites/shopivet/Listing";
import { type Card, getCard, listCards, parseListQuery, searchCards } from "@/lib/catalog";
import { withLive } from "@/server/live-catalog";
import { WishlistLoader } from "@/components/sites/shopivet/WishlistLoader";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const sp = await searchParams;
  if (first(sp.view) === "wishlist") return { title: "قائمة الأمنيات" };
  const q = first(sp.q).trim();
  return { title: q ? `نتائج البحث عن "${q}"` : "البحث", robots: { index: false } };
}

export default async function SearchPage({ searchParams }: Props) {
  const sp = await searchParams;

  // The header's heart links here; the list lives in the visitor's browser (localStorage).
  if (first(sp.view) === "wishlist") {
    const handles = first(sp.items).split(",").filter(Boolean);
    const cards = handles.map(getCard).filter((c): c is Card => Boolean(c));
    const q = parseListQuery(sp);
    return (
      <>
        <PageHeading title="قائمة الأمنيات" crumbs={[{ title: "قائمة الأمنيات" }]} />
        <WishlistLoader hasItems={handles.length > 0} />
        <Listing
          result={listCards(await withLive(cards), q)}
          q={q}
          basePath="/search"
          extra={{ view: "wishlist", items: handles.join(",") }}
          empty={
            <>
              قائمة الأمنيات فارغة. اضغط على القلب في أي منتج لإضافته هنا.
              <br />
              <Link href="/collections/all">تصفّح المنتجات</Link>
            </>
          }
        />
      </>
    );
  }

  const term = first(sp.q).trim();
  const q = parseListQuery(sp);
  const result = listCards(await withLive(term ? searchCards(term) : []), q);
  return (
    <>
      <PageHeading
        title={term ? `نتائج البحث عن "${term}"` : "البحث في المتجر"}
        crumbs={[{ title: "البحث" }]}
        count={term ? result.total : undefined}
      />
      <Listing
        result={result}
        q={q}
        basePath="/search"
        extra={term ? { q: term } : {}}
        empty={
          term ? (
            <>
              لم نجد نتائج لـ &quot;{term}&quot;. جرّب كلمة أخرى أو اسم الماركة.
              <br />
              <Link href="/collections/all">تصفّح جميع المنتجات</Link>
            </>
          ) : (
            <>اكتب اسم المنتج أو الماركة في مربع البحث بالأعلى.</>
          )
        }
      />
    </>
  );
}
