import { BASE } from "@/lib/base-path";
import Link from "next/link";
import { isOrderStatus, STATUS_LABELS, type OrderStatus } from "@/lib/order-status";
import { listOrders, ORDERS_PER_PAGE, orderTotals } from "@/server/admin-orders";
import { getDb } from "@/server/db";
import s from "../admin.module.css";
import { requireAdmin } from "../session";
import { aed, first, Pager, pageNumber, type SearchParams, StatusBadge, when, withQuery } from "../ui";

export default async function AdminOrdersPage({ searchParams }: { searchParams: SearchParams }) {
  await requireAdmin();
  const sp = await searchParams;
  const search = first(sp.q);
  const raw = first(sp.status);
  const status = isOrderStatus(raw) ? raw : undefined;
  const page = pageNumber(sp.page);
  const db = await getDb();
  const [{ rows, total }, { counts, due }] = await Promise.all([listOrders(db, { status, search, page }), orderTotals(db)]);

  return (
    <>
      <div className={s.head}>
        <h1>الطلبات</h1>
        <form action={`${BASE}/admin`} className={s.search} role="search">
          {status && <input type="hidden" name="status" value={status} />}
          <input name="q" type="search" defaultValue={search} placeholder="رقم الطلب أو الاسم أو الجوال" aria-label="بحث في الطلبات" />
          <button className={s.small}>بحث</button>
        </form>
      </div>
      <section className={s.card}>
        <nav className={s.tabs} aria-label="تصفية الطلبات">
          <Link href={withQuery("/admin", { q: search })} aria-current={status ? undefined : "page"}>
            الكل
          </Link>
          {(Object.keys(STATUS_LABELS) as OrderStatus[]).map((k) => (
            <Link key={k} href={withQuery("/admin", { status: k, q: search })} aria-current={status === k ? "page" : undefined}>
              {STATUS_LABELS[k]}
              <span>{counts[k] ?? 0}</span>
            </Link>
          ))}
        </nav>
        {due > 0 && (
          <p>
            طلبات اتوصّلت ولسه ما اتحصّلتش: <strong>{aed(due)}</strong>
          </p>
        )}
        {rows.length === 0 ? (
          <p className={s.empty}>{search || status ? "مفيش طلبات مطابقة." : "لسه مفيش طلبات. أول طلب هيظهر هنا لوحده."}</p>
        ) : (
          <table className={s.table}>
            <thead>
              <tr>
                <th>الطلب</th>
                <th>الحالة</th>
                <th>العميل</th>
                <th>القطع</th>
                <th>الإجمالي</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((o) => (
                <tr key={o.number}>
                  <td>
                    <Link href={`/admin/orders/${o.number}`}>
                      <bdi>{o.number}</bdi>
                    </Link>
                    <span className={s.sub}>{when(o.created_at)}</span>
                  </td>
                  <td>
                    <StatusBadge status={o.status} />
                    {o.status === "delivered" && <span className={s.sub}>{o.payment_status === "paid" ? "اتحصّل" : "لم يُحصَّل"}</span>}
                  </td>
                  <td className={s.title}>
                    {o.name}
                    <span className={s.sub}>
                      {o.emirate} · <bdi dir="ltr">{o.phone}</bdi>
                    </span>
                  </td>
                  <td className={s.num}>
                    {o.units}
                    <span className={s.phoneOnly}> قطعة</span>
                  </td>
                  <td className={s.num}>
                    {aed(o.subtotal_fils + (o.shipping_fils ?? 0))}
                    {o.shipping_fils == null && <span className={s.sub}>من غير الشحن</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <Pager page={page} pages={Math.ceil(total / ORDERS_PER_PAGE)} href={(n) => withQuery("/admin", { status, q: search, page: n })} />
      </section>
    </>
  );
}
