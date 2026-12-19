import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/sites/shopivet/Listing";
import { OrderBox } from "@/components/sites/shopivet/OrderBox";
import { ProductGallery } from "@/components/sites/shopivet/ProductGallery";
import { Reviews } from "@/components/sites/shopivet/Reviews";
import { ProductSection, SIX_LAYOUT } from "@/components/sites/shopivet/Sections";
import { ShareLinks } from "@/components/sites/shopivet/ShareLinks";
import s from "@/components/sites/shopivet/product-page.module.css";
import {
  decodeHandle,
  formatPrice,
  getCollection,
  getProduct,
  relatedCards,
  salePercent,
  toProduct,
} from "@/lib/catalog";
import { getDb } from "@/server/db";
import { liveProduct, withLive } from "@/server/live-catalog";
import { productReviews } from "@/server/reviews";

export type ProductPageProps = { params: Promise<{ handle?: string; product?: string }> };

async function load(params: ProductPageProps["params"]) {
  const p = await params;
  return getProduct(decodeHandle((p.product ?? p.handle)!));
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
  const exported = await load(params);
  if (!exported) notFound();
  const p = await liveProduct(exported);
  if (!p) notFound();
  const reviews = await getDb()
    .then((db) => productReviews(db, p.handle))
    .catch(() => []);

  const col = p.collections.map(getCollection).find(Boolean);
  const off = salePercent(p.price, p.compareAt);
  const related = (await withLive(relatedCards(p))).filter((c) => c.a);

  return (
    <>
      <div className={s.bcBar}>
        <div className={`sv-container ${s.bcRow}`}>
          <Breadcrumbs
            crumbs={[...(col ? [{ title: col.title, href: `/collections/${encodeURIComponent(col.handle)}` }] : []), { title: p.title }]}
          />
          {col && (
            <Link className={s.bcAll} href={`/collections/${encodeURIComponent(col.handle)}`} aria-label={`العودة إلى ${col.title}`}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z" />
              </svg>
            </Link>
          )}
        </div>
      </div>

      <div className={`sv-container ${s.layout}`}>
        <ProductGallery images={p.images} title={p.title} />

        <div className={s.info}>
          <h1 className={s.title}>{p.title}</h1>
          {p.titleEn && p.titleEn !== p.title && <p className={s.titleEn}>{p.titleEn}</p>}

          <div className={s.price}>
            <span className="sr-only">{off ? "سعر التخفيض" : "السعر العادي"}</span>
            <span className={s.now}>{formatPrice(p.price)}</span>
            {off && (
              <>
                <s className={s.was}>
                  <span className="sr-only">السعر العادي</span>
                  {formatPrice(p.compareAt)}
                </s>
                <span className={s.off}>-{off}%</span>
              </>
            )}
          </div>

          <p className={`${s.stock} ${p.available ? s.inStock : s.outStock}`}>
            <span className={s.dot} aria-hidden="true" />
            {p.available ? "متوفر" : "غير متوفر"}
          </p>

          <OrderBox
            handle={p.handle}
            title={p.title}
            sku={p.sku}
            available={p.available}
            price={formatPrice(p.price)}
            image={p.images[0]?.src ?? null}
          />

          <p className={s.secure}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="4" y="11" width="16" height="10" rx="2" />
              <path d="M8 11V7a4 4 0 0 1 8 0v4" />
            </svg>
            الدفع نقداً عند الاستلام، بدون بطاقة
          </p>
          <p className={s.ship}>🚚 التوصيل داخل الإمارات خلال 2–3 أيام عمل</p>

          <dl className={s.meta}>
            {p.vendor && (
              <div>
                <dt>العلامة التجارية:</dt>
                <dd>{p.vendor}</dd>
              </div>
            )}
            {p.sku && (
              <div>
                <dt>SKU:</dt>
                <dd dir="ltr">{p.sku}</dd>
              </div>
            )}
            {col && (
              <div>
                <dt>القسم:</dt>
                <dd>
                  <Link href={`/collections/${encodeURIComponent(col.handle)}`}>{col.title}</Link>
                </dd>
              </div>
            )}
          </dl>

          {p.html && <div className={s.desc} dangerouslySetInnerHTML={{ __html: p.html }} />}
          <ShareLinks title={p.title} />
        </div>
      </div>

      {related.length > 0 && (
        <ProductSection
          data={{ heading: "منتجات قد تعجبك أيضاً", items: related.map(toProduct), viewAll: null }}
          layout={SIX_LAYOUT}
        />
      )}

      <Reviews reviews={reviews} />
    </>
  );
}

