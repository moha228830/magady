import { getLocale } from "@/i18n/server";
import type { Metadata } from "next";
import { Link } from "@/i18n/client";
import { notFound } from "next/navigation";
import { Listing, PageHeading } from "@/components/store/Listing";
import { SubCollections } from "@/components/store/SubCollections";
import { translator } from "@/i18n/translate";
import { decodeHandle, listCards, parseListQuery } from "@/lib/catalog";
import { addedCollections, collectionCards, findCollection } from "@/server/live-catalog";

type Props = {
  params: Promise<{ handle: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const ALL = { title: "جميع المنتجات", description: "" };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const handle = decodeHandle((await params).handle);
  const locale = await getLocale();
  const t = translator(locale);
  const col = handle === "all" ? { title: t(ALL.title), description: "" } : await findCollection(handle, locale);
  if (!col) return {};
  const text = col.description.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  return { title: col.title, description: text.slice(0, 160) || undefined };
}

export default async function CollectionPage({ params, searchParams }: Props) {
  const raw = (await params).handle;
  const handle = decodeHandle(raw);
  const locale = await getLocale();
  const t = translator(locale);
  const col = await findCollection(handle, locale);
  if (!col && handle !== "all") notFound();

  const q = parseListQuery(await searchParams);
  const result = listCards(await collectionCards(handle), q);
  // the menu does not know collections made in the dashboard, so the list of all products leads to them
  const added = handle === "all" ? await addedCollections() : [];
  const title = col?.title ?? t(ALL.title);

  return (
    <>
      <PageHeading title={title} crumbs={[{ title }]} count={result.total} />
      <SubCollections handle={handle} more={added} />
      <Listing
        result={result}
        q={q}
        basePath={`/collections/${raw}`}
        empty={
          q.inStock || q.animal || q.vendor || q.min != null || q.max != null ? (
            <>{t("لا توجد منتجات تطابق الفلاتر المختارة.")}</>
          ) : (
            <>
              {t("لم تتم إضافة منتجات هذا القسم بعد.")}
              <br />
              <Link href="/collections/all">{t("تصفّح جميع المنتجات")}</Link>
            </>
          )
        }
      />
    </>
  );
}
