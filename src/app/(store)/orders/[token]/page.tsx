import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { WhatsAppIcon } from "@/components/store/icons";
import { PageHeading } from "@/components/store/Listing";
import { ReviewForm } from "./ReviewForm";
import { OrderLines } from "@/components/store/OrderLines";
import s from "@/components/store/cart.module.css";
import { STORE_NAME } from "@/domain/brand";
import { whatsappUrl } from "@/domain/contacts";
import { formatPrice } from "@/lib/catalog";
import { orderTotal, STATUS_LABELS } from "@/domain/order-status";
import { getDb } from "@/server/db";
import { getOrderByToken } from "@/server/orders";
import { reviewedHandles } from "@/server/reviews";
import { storeInfo } from "../../../_lib/store-info";

// the address is the only key to the order, so it must not leak to search engines or other sites
export const metadata: Metadata = { title: "طلبك", robots: { index: false }, referrer: "no-referrer" };

const fils = (n: number) => formatPrice(n / 100);

export default async function OrderPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const o = await getOrderByToken(await getDb(), token);
  if (!o) notFound();
  const done = o.status === "delivered" ? await reviewedHandles(await getDb(), token) : [];
  const toReview = o.status === "delivered" ? o.items.filter((i) => !done.includes(i.handle)) : [];

  const message = [
    `مرحباً ${STORE_NAME}، طلبي رقم ${o.number}`,
    ...o.items.map((i) => `- ${i.title} × ${i.qty}`),
    `المجموع بدون الشحن: ${fils(o.subtotal_fils - o.discount_fils)}`,
  ].join("\n");
  const chat = whatsappUrl((await storeInfo()).contacts, message);

  return (
    <>
      <PageHeading title={`طلب رقم ${o.number}`} crumbs={[{ title: `طلب رقم ${o.number}` }]} />
      <div className={`sv-container ${s.page}`}>
        <section className={s.receipt}>
          <h2>{o.status === "pending" ? "استلمنا طلبك، شكراً لك" : `حالة الطلب: ${STATUS_LABELS[o.status]}`}</h2>
          {o.status === "pending" && (
            <p>سيتواصل معك فريقنا لتأكيد الطلب ورسوم الشحن. احفظ رابط هذه الصفحة لمتابعة حالة الطلب.</p>
          )}
          <dl>
            <dt>الحالة</dt>
            <dd>{STATUS_LABELS[o.status]}</dd>
            <dt>الدفع</dt>
            <dd>الدفع عند الاستلام</dd>
            <dt>الاسم</dt>
            <dd>{o.name}</dd>
            <dt>الجوال</dt>
            <dd>
              <bdi dir="ltr">{o.phone}</bdi>
            </dd>
            <dt>العنوان</dt>
            <dd>
              {o.emirate}، {o.address}
            </dd>
            {o.notes && (
              <>
                <dt>ملاحظات</dt>
                <dd>{o.notes}</dd>
              </>
            )}
          </dl>
          {chat ? (
            <a href={chat} target="_blank" rel="noopener noreferrer" className={s.primary}>
              <WhatsAppIcon />
              تواصل معنا بخصوص الطلب
            </a>
          ) : (
            <Link href="/pages/contact" className={s.primary}>
              تواصل معنا بخصوص الطلب
            </Link>
          )}
          <Link href="/" className={s.secondary}>
            متابعة التسوق
          </Link>
          {toReview.length > 0 && (
            <div>
              <h2>قيّم مشترياتك</h2>
              <p>يظهر تقييمك مع اسمك الأول في صفحة المنتج بعد مراجعته.</p>
              {toReview.map((i) => (
                <ReviewForm key={i.handle} token={token} handle={i.handle} title={i.title} />
              ))}
            </div>
          )}
          {done.length > 0 && <p>شكراً، وصلنا تقييمك.</p>}
        </section>
        <aside className={s.summary} aria-label="ملخص الطلب">
          <h2>المنتجات</h2>
          <OrderLines
            lines={o.items.map((i) => ({
              id: i.handle,
              title: i.title,
              image: i.image,
              qty: i.qty,
              total: fils(i.unit_fils * i.qty),
            }))}
          />
          {o.discount_fils > 0 && (
            <div className={`${s.totalRow} ${s.saving}`}>
              <span>
                خصم <bdi>{o.discount_code}</bdi>
              </span>
              <span>−{fils(o.discount_fils)}</span>
            </div>
          )}
          <div className={s.totalRow}>
            <span>الشحن</span>
            <span>{o.shipping_fils == null ? "يُحدَّد عند التأكيد" : fils(o.shipping_fils)}</span>
          </div>
          <div className={`${s.totalRow} ${s.grand}`}>
            <span>{o.shipping_fils == null ? "الإجمالي بدون الشحن" : "الإجمالي"}</span>
            <strong>{fils(orderTotal(o))}</strong>
          </div>
        </aside>
      </div>
    </>
  );
}
