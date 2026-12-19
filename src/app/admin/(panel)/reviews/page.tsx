import Link from "next/link";
import { productHref } from "@/lib/catalog";
import { getDb } from "@/server/db";
import { listReviews, REVIEWS_PER_PAGE, type ReviewStatus } from "@/server/reviews";
import { reviewStatusAction } from "../../actions";
import s from "../../admin.module.css";
import { requireAdmin } from "../../session";
import { first, Pager, pageNumber, type SearchParams, when, withQuery } from "../../ui";

const TABS: [ReviewStatus, string][] = [
  ["pending", "بانتظار المراجعة"],
  ["published", "منشورة"],
  ["hidden", "مخفية"],
];

function Move({ id, status, label }: { id: string; status: ReviewStatus; label: string }) {
  return (
    <form action={reviewStatusAction}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="status" value={status} />
      <button className={s.small}>{label}</button>
    </form>
  );
}

export default async function ReviewsPage({ searchParams }: { searchParams: SearchParams }) {
  await requireAdmin();
  const sp = await searchParams;
  const status = TABS.find(([k]) => k === first(sp.status))?.[0] ?? "pending";
  const page = pageNumber(sp.page);
  const { rows, total } = await listReviews(await getDb(), status, page);
  return (
    <>
      <h1>تقييمات العملاء</h1>
      <section className={s.card}>
        <nav className={s.tabs} aria-label="تصفية التقييمات">
          {TABS.map(([k, label]) => (
            <Link key={k} href={withQuery("/admin/reviews", { status: k })} aria-current={status === k ? "page" : undefined}>
              {label}
            </Link>
          ))}
        </nav>
        {rows.length === 0 ? (
          <p className={s.empty}>مفيش تقييمات هنا. العميل يقدر يقيّم من صفحة طلبه بعد ما يتوصّل.</p>
        ) : (
          <ol className={s.log}>
            {rows.map((r) => (
              <li key={r.id} className={s.more}>
                <strong>{r.rating} من 5</strong> · <Link href={productHref(r.handle)} target="_blank">{r.title}</Link>
                {r.body && <p className={s.title}>{r.body}</p>}
                <span className={s.sub}>
                  {r.name} · <Link href={`/admin/orders/${r.number}`}>{r.number}</Link> · {when(r.created_at)}
                </span>
                <div className={s.stockForm}>
                  {status !== "published" && <Move id={r.id} status="published" label="نشر" />}
                  {status !== "hidden" && <Move id={r.id} status="hidden" label="إخفاء" />}
                </div>
              </li>
            ))}
          </ol>
        )}
        <Pager page={page} pages={Math.ceil(total / REVIEWS_PER_PAGE)} href={(n) => withQuery("/admin/reviews", { status, page: n })} />
      </section>
    </>
  );
}
