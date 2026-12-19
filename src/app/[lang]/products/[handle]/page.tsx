import { getLocale } from "@/i18n/server";
import type { Metadata } from "next";
import { Link } from "@/i18n/client";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/store/Listing";
import { Description } from "@/components/store/Description";
import { CashIcon, ReturnIcon, Stars, TruckIcon } from "@/components/store/icons";
import { OrderBox } from "@/components/store/OrderBox";
import { ProductGallery } from "@/components/store/ProductGallery";
import { Reviews } from "@/components/store/Reviews";
import { ProductSection } from "@/components/store/Sections";
import { ShareLinks } from "@/components/store/ShareLinks";
import s from "@/components/store/product-page.module.css";
import { translator } from "@/i18n/translate";
import {
  decodeHandle,
  formatPrice,
  salePercent,
  toProduct,
} from "@/lib/catalog";
import { getDb } from "@/server/db";
import { findCollection, findProduct, relatedCards } from "@/server/live-catalog";
import { productReviews } from "@/server/reviews";
import { storeInfo } from "../../../_lib/store-info";

export type ProductPageProps = { params: Promise<{ handle?: string; product?: string }> };

async function load(params: ProductPageProps["params"]) {
  const p = await params;
  return findProduct(decodeHandle((p.product ?? p.handle)!), await getLocale());
}

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const p = await load(params);
  if (!p) return {};
  const text = p.html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  return {
    title: p.title,
    description: text.slice(0, 160) || undefined,
    openGraph: p.images[0] ? { images: [p.images[0].src] } : undefined,
  };
}

export default async function ProductPage({ params }: ProductPageProps) {
  const p = await load(params);
  if (!p) notFound();
  const locale = await getLocale();
  const t = translator(locale);
  const reviews = await getDb()
    .then((db) => productReviews(db, p.handle))
    .catch(() => []);

  const col = (await Promise.all(p.collections.map((h) => findCollection(h, locale)))).find(Boolean);
  const { contacts } = await storeInfo();
  const off = salePercent(p.price, p.compareAt);
  const related = await relatedCards(p);

  const rating = reviews.length ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length : 0;
  const [amount, unit] = formatPrice(p.price, locale).split(" ");
  const colHref = col ? `/collections/${encodeURIComponent(col.handle)}` : undefined;
  const brandHref = `/collections/all?vendor=${encodeURIComponent(p.vendor)}`;

  return (
    <>
      <div className={`sv-container ${s.layout}`}>
        <ProductGallery images={p.images} title={p.title} />

        <div className={s.info}>
          <Breadcrumbs crumbs={[...(col ? [{ title: col.title, href: colHref }] : []), { title: p.title }]} className={s.trail} />

          {p.vendor && (
            <Link href={brandHref} className={s.vendor}>
              <bdi>{p.vendor}</bdi>
            </Link>
          )}
          <h1 className={s.title}>{p.title}</h1>
          {p.titleEn && p.titleEn !== p.title && <p className={s.titleEn}>{p.titleEn}</p>}
          {reviews.length > 0 && (
            <a href="#reviews" className={s.rating}>
              <Stars rating={rating} className={s.stars} />
              {t("{n} من 5", { n: rating.toFixed(1) })} · {reviews.length === 1 ? t("تقييم واحد") : t("{n} تقييمات", { n: reviews.length })}
            </a>
          )}

          {amount && (
            <div className={s.price}>
              <p className={s.now}>
                <span className="sr-only">{t(off ? "سعر التخفيض" : "السعر العادي")}</span>
                {amount} <small>{unit}</small>
              </p>
              {off && (
                <>
                  <s className={s.was}>
                    <span className="sr-only">{t("السعر العادي")}</span>
                    {formatPrice(p.compareAt, locale)}
                  </s>
                  <span className={s.off}>{t("وفّر")} {off}%</span>
                </>
              )}
              <span className={s.tax}>{t("شامل الضريبة")}</span>
            </div>
          )}

          <p className={`${s.stock} ${p.available ? s.inStock : s.outStock}`}>
            <span className={s.dot} aria-hidden="true" />
            {t(p.available ? "متوفر" : "غير متوفر")}
          </p>

          <OrderBox
            handle={p.handle}
            title={p.title}
            sku={p.sku}
            available={p.available}
            price={formatPrice(p.price, locale)}
            image={p.images[0]?.src ?? null}
            contacts={contacts}
          />

          <ul className={s.promises}>
            <li>
              <TruckIcon />
              <b>{t("توصيل 2–3 أيام عمل")}</b>
              {t("داخل الإمارات")}
            </li>
            <li>
              <CashIcon />
              <b>{t("الدفع عند الاستلام")}</b>
              {t("نقداً لما يوصلك طلبك")}
            </li>
            <li>
              <ReturnIcon />
              <b>{t("الاسترجاع")}</b>
              <Link href="/policies/refund-policy">{t("اقرأ السياسة")}</Link>
            </li>
          </ul>
        </div>
      </div>

      <section className={s.details} aria-label={t("تفاصيل المنتج")}>
        <div className={`sv-container ${s.detailsRow}`}>
          <div className={s.facts}>
            <h2>{t("تفاصيل المنتج")}</h2>
            <dl>
              {p.vendor && (
                <div>
                  <dt>{t("العلامة التجارية")}</dt>
                  <dd>
                    <bdi>{p.vendor}</bdi>
                  </dd>
                </div>
              )}
              {col && colHref && (
                <div>
                  <dt>{t("القسم")}</dt>
                  <dd>
                    <Link href={colHref}>{col.title}</Link>
                  </dd>
                </div>
              )}
              {p.sku && (
                <div>
                  <dt>{t("رمز المنتج")}</dt>
                  <dd>
                    <bdi dir="ltr">{p.sku}</bdi>
                  </dd>
                </div>
              )}
            </dl>
            <ShareLinks title={p.title} />
          </div>
          {p.html && <Description html={p.html} />}
        </div>
      </section>

      <ProductSection heading={t("منتجات قد تعجبك أيضاً")} items={related.map((c) => toProduct(c, locale))} />
      <Reviews reviews={reviews} />
    </>
  );
}
