import { getT } from "@/i18n/server";
import type { Metadata } from "next";
import { Link } from "@/i18n/client";
import { Listing, PageHeading } from "@/components/store/Listing";
import { listCards, parseListQuery } from "@/lib/catalog";
import { cardsOf, findCards } from "@/server/live-catalog";
import { WishlistLoader } from "@/components/store/WishlistLoader";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const sp = await searchParams;
  const t = await getT();
  if (first(sp.view) === "wishlist") return { title: t("قائمة الأمنيات") };
  const q = first(sp.q).trim();
  return { title: q ? t('نتائج البحث عن "{term}"', { term: q }) : t("البحث"), robots: { index: false } };
}

export default async function SearchPage({ searchParams }: Props) {
  const sp = await searchParams;
  const t = await getT();

  // The header's heart links here; the list lives in the visitor's browser (localStorage).
  if (first(sp.view) === "wishlist") {
    const handles = first(sp.items).split(",").filter(Boolean);
    const q = parseListQuery(sp);
    return (
      <>
        <PageHeading title={t("قائمة الأمنيات")} crumbs={[{ title: t("قائمة الأمنيات") }]} />
        <WishlistLoader shown={handles} />
        <Listing
          result={listCards(await cardsOf(handles), q)}
          q={q}
          basePath="/search"
          extra={{ view: "wishlist", items: handles.join(",") }}
          empty={
            <>
              {t("قائمة الأمنيات فارغة. اضغط على القلب في أي منتج لإضافته هنا.")}
              <br />
              <Link href="/collections/all">{t("تصفّح المنتجات")}</Link>
            </>
          }
        />
      </>
    );
  }

  const term = first(sp.q).trim();
  const q = parseListQuery(sp);
  const result = listCards(term ? await findCards(term) : [], q);
  return (
    <>
      <PageHeading
        title={term ? t('نتائج البحث عن "{term}"', { term }) : t("البحث في المتجر")}
        crumbs={[{ title: t("البحث") }]}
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
              {t('لم نجد نتائج لـ "{term}". جرّب كلمة أخرى أو اسم الماركة.', { term })}
              <br />
              <Link href="/collections/all">{t("تصفّح جميع المنتجات")}</Link>
            </>
          ) : (
            <>{t("اكتب اسم المنتج أو الماركة في مربع البحث بالأعلى.")}</>
          )
        }
      />
    </>
  );
}
