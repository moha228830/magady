import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/store/Listing";
import { CashIcon, TruckIcon } from "@/components/store/icons";
import { OrderBox } from "@/components/store/OrderBox";
import { ProductGallery } from "@/components/store/ProductGallery";
import { Reviews } from "@/components/store/Reviews";
import { ProductSection } from "@/components/store/Sections";
import { ShareLinks } from "@/components/store/ShareLinks";
import s from "@/components/store/product-page.module.css";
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
  return findProduct(decodeHandle((p.product ?? p.handle)!));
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
  const reviews = await getDb()
    .then((db) => productReviews(db, p.handle))
    .catch(() => []);

  const col = (await Promise.all(p.collections.map(findCollection))).find(Boolean);
  const { contacts } = await storeInfo();
  const off = salePercent(p.price, p.compareAt);
  const related = await relatedCards(p);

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
          {p.vendor && <bdi className={s.vendor}>{p.vendor}</bdi>}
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
            contacts={contacts}
          />

          <ul className={s.promises}>
            <li>
              <TruckIcon />
              التوصيل داخل الإمارات خلال 2–3 أيام عمل
            </li>
            <li>
              <CashIcon />
              الدفع نقداً عند الاستلام
            </li>
          </ul>

          <dl className={s.meta}>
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
          heading="منتجات قد تعجبك أيضاً"
          items={related.map(toProduct)}
        />
      )}

      <Reviews reviews={reviews} />
    </>
  );
}

