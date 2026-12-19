import { getLocale } from "@/i18n/server";
import type { Metadata } from "next";
import { Link } from "@/i18n/client";
import { notFound } from "next/navigation";
import { WhatsAppIcon } from "@/components/store/icons";
import { PageHeading } from "@/components/store/Listing";
import { ReviewForm } from "./ReviewForm";
import { OrderLines } from "@/components/store/OrderLines";
import s from "@/components/store/cart.module.css";
import { STORE_NAME } from "@/domain/brand";
import { whatsappUrl } from "@/domain/contacts";
import { translator } from "@/i18n/translate";
import { formatPrice } from "@/lib/catalog";
import { orderTotal, STATUS_LABELS } from "@/domain/order-status";
import { getDb } from "@/server/db";
import { getOrderByToken } from "@/server/orders";
import { reviewedHandles } from "@/server/reviews";
import { storeInfo } from "../../../_lib/store-info";

// the address is the only key to the order, so it must not leak to search engines or other sites
export async function generateMetadata(): Promise<Metadata> {
  return { title: translator(await getLocale())("طلبك"), robots: { index: false }, referrer: "no-referrer" };
}


export default async function OrderPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const locale = await getLocale();
  const t = translator(locale);
  const fils = (n: number) => formatPrice(n / 100, locale);
  const o = await getOrderByToken(await getDb(), token);
  if (!o) notFound();
  const done = o.status === "delivered" ? await reviewedHandles(await getDb(), token) : [];
  const toReview = o.status === "delivered" ? o.items.filter((i) => !done.includes(i.handle)) : [];

  const message = [
    t("مرحباً {store}، طلبي رقم {n}", { store: STORE_NAME, n: o.number }),
    ...o.items.map((i) => `- ${i.title} × ${i.qty}`),
    t("المجموع بدون الشحن: {sum}", { sum: fils(o.subtotal_fils - o.discount_fils) }),
  ].join("\n");
  const chat = whatsappUrl((await storeInfo()).contacts, message);

  return (
    <>
      <PageHeading title={t("طلب رقم {n}", { n: o.number })} crumbs={[{ title: t("طلب رقم {n}", { n: o.number }) }]} />
      <div className={`sv-container ${s.page}`}>
        <section className={s.receipt}>
          <h2>{o.status === "pending" ? t("استلمنا طلبك، شكراً لك") : t("حالة الطلب: {status}", { status: t(STATUS_LABELS[o.status]) })}</h2>
          {o.status === "pending" && (
            <p>{t("سيتواصل معك فريقنا لتأكيد الطلب ورسوم الشحن. احفظ رابط هذه الصفحة لمتابعة حالة الطلب.")}</p>
          )}
          <dl>
            <dt>{t("الحالة")}</dt>
            <dd>{t(STATUS_LABELS[o.status])}</dd>
            <dt>{t("الدفع")}</dt>
            <dd>{t("الدفع عند الاستلام")}</dd>
            <dt>{t("الاسم")}</dt>
            <dd>{o.name}</dd>
            <dt>{t("الجوال")}</dt>
            <dd>
              <bdi dir="ltr">{o.phone}</bdi>
            </dd>
            <dt>{t("العنوان")}</dt>
            <dd>
              {t(o.emirate)}، {o.address}
            </dd>
            {o.notes && (
              <>
                <dt>{t("ملاحظات")}</dt>
                <dd>{o.notes}</dd>
              </>
            )}
          </dl>
          {chat ? (
            <a href={chat} target="_blank" rel="noopener noreferrer" className={s.primary}>
              <WhatsAppIcon />
              {t("تواصل معنا بخصوص الطلب")}
            </a>
          ) : (
            <Link href="/pages/contact" className={s.primary}>
              {t("تواصل معنا بخصوص الطلب")}
            </Link>
          )}
          <Link href="/" className={s.secondary}>
            {t("متابعة التسوق")}
          </Link>
          {toReview.length > 0 && (
            <div>
              <h2>{t("قيّم مشترياتك")}</h2>
              <p>{t("يظهر تقييمك مع اسمك الأول في صفحة المنتج بعد مراجعته.")}</p>
              {toReview.map((i) => (
                <ReviewForm key={i.handle} token={token} handle={i.handle} title={i.title} />
              ))}
            </div>
          )}
          {done.length > 0 && <p>{t("شكراً، وصلنا تقييمك.")}</p>}
        </section>
        <aside className={s.summary} aria-label={t("ملخص الطلب")}>
          <h2>{t("المنتجات")}</h2>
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
                {t("خصم")} <bdi>{o.discount_code}</bdi>
              </span>
              <span>−{fils(o.discount_fils)}</span>
            </div>
          )}
          <div className={s.totalRow}>
            <span>{t("الشحن")}</span>
            <span>{o.shipping_fils == null ? t("يُحدَّد عند التأكيد") : fils(o.shipping_fils)}</span>
          </div>
          <div className={`${s.totalRow} ${s.grand}`}>
            <span>{t(o.shipping_fils == null ? "الإجمالي بدون الشحن" : "الإجمالي")}</span>
            <strong>{fils(orderTotal(o))}</strong>
          </div>
        </aside>
      </div>
    </>
  );
}
