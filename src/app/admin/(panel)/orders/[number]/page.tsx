import Link from "next/link";
import { notFound } from "next/navigation";
import { productHref } from "@/lib/catalog";
import { STATUS_LABELS } from "@/lib/order-status";
import { getOrder } from "@/server/admin-orders";
import { getDb } from "@/server/db";
import s from "../../../admin.module.css";
import { OrderSteps, PaidForm } from "../../../forms";
import { requireAdmin } from "../../../session";
import { aed, StatusBadge, when } from "../../../ui";

export default async function AdminOrderPage({ params }: { params: Promise<{ number: string }> }) {
  await requireAdmin();
  const o = await getOrder(await getDb(), (await params).number);
  if (!o) notFound();
  const total = aed(o.subtotal_fils + (o.shipping_fils ?? 0));
  const hello = `مرحباً ${o.name}، معك متجر شوبيفيت بخصوص طلبك رقم ${o.number}.`;
  const canStep = ["pending", "confirmed", "shipped"].includes(o.status);

  return (
    <>
      <div className={s.head}>
        <h1>
          طلب <bdi>{o.number}</bdi> <StatusBadge status={o.status} />
        </h1>
        <Link href="/admin">كل الطلبات</Link>
      </div>
      <div className={s.cols}>
        <div className={s.column}>
          <section className={s.card}>
            <h2>المنتجات</h2>
            <table className={s.table}>
              <thead>
                <tr>
                  <th>المنتج</th>
                  <th>الكمية</th>
                  <th>السعر</th>
                  <th>الإجمالي</th>
                </tr>
              </thead>
              <tbody>
                {o.items.map((i) => (
                  <tr key={i.handle}>
                    <td className={`${s.title} ${s.wide}`}>
                      <Link href={productHref(i.handle)} target="_blank">
                        {i.title}
                      </Link>
                      {i.sku && (
                        <span className={s.sub}>
                          <bdi>{i.sku}</bdi>
                        </span>
                      )}
                      {i.stock != null && canStep && <span className={s.sub}>على الرف: {i.stock}</span>}
                    </td>
                    <td className={s.num}>
                      <span className={s.phoneOnly}>الكمية: </span>
                      {i.qty}
                    </td>
                    <td className={s.num}>{aed(i.unit_fils)}</td>
                    <td className={`${s.num} ${s.wide}`}>
                      <span className={s.phoneOnly}>الإجمالي: </span>
                      {aed(i.unit_fils * i.qty)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className={s.total}>
              <span>المجموع الفرعي</span>
              <span>{aed(o.subtotal_fils)}</span>
            </div>
            <div className={s.total}>
              <span>الشحن</span>
              <span>{o.shipping_fils == null ? "لم يُحدَّد بعد" : aed(o.shipping_fils)}</span>
            </div>
            <div className={`${s.total} ${s.grand}`}>
              <span>المطلوب عند الاستلام</span>
              <span>{total}</span>
            </div>
          </section>
          <section className={s.card}>
            <h2>سجل الطلب</h2>
            <ol className={s.log}>
              {o.events.map((e, i) => (
                <li key={i}>
                  {e.what === "paid" ? "استلام المبلغ" : e.what === "pending" ? "وصول الطلب" : STATUS_LABELS[e.what]}
                  {e.note && `: ${e.note}`}
                  <span className={s.sub}>{when(e.at)}</span>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <div className={`${s.column} ${s.side}`}>
          {canStep && (
            <section className={s.card}>
              <h2>الخطوة التالية</h2>
              <OrderSteps
                key={o.status}
                number={o.number}
                status={o.status}
                shipping={o.shipping_fils == null ? "" : (o.shipping_fils / 100).toString()}
              />
            </section>
          )}
          {o.status === "delivered" && (
            <section className={s.card}>
              <h2>التحصيل</h2>
              {o.payment_status === "paid" ? <p className={s.ok}>المبلغ اتحصّل.</p> : <PaidForm number={o.number} total={total} />}
            </section>
          )}
          <section className={s.card}>
            <h2>العميل</h2>
            <dl className={s.facts}>
              <dt>الاسم</dt>
              <dd>{o.name}</dd>
              <dt>الجوال</dt>
              <dd>
                <a href={`tel:${o.phone}`}>
                  <bdi dir="ltr">{o.phone}</bdi>
                </a>
              </dd>
              <dt>الإمارة</dt>
              <dd>{o.emirate}</dd>
              <dt>العنوان</dt>
              <dd>{o.address}</dd>
              {o.notes && (
                <>
                  <dt>ملاحظات</dt>
                  <dd>{o.notes}</dd>
                </>
              )}
            </dl>
            <a
              href={`https://wa.me/${o.phone.slice(1)}?text=${encodeURIComponent(hello)}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              راسل العميل على واتساب
            </a>
          </section>
        </div>
      </div>
    </>
  );
}
