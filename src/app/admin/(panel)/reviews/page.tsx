import Link from "next/link";
import { Stars } from "@/components/sites/shopivet/icons";
import type { ReviewStatus } from "@/domain/reviews";
import { listReviews, REVIEWS_PER_PAGE } from "@/server/reviews";
import { first, pageNumber, when, withQuery, type SearchParams } from "../../_lib/format";
import { requireAdmin } from "../../_lib/session";
import { ActionForm } from "../../_ui/form";
import { Card, Empty, PageHeader, Pager, Stack, Sub, Tabs } from "../../_ui/kit";
import s from "../../_ui/kit.module.css";
import { adminProductHref } from "../../_ui/ProductName";
import { reviewAction } from "./actions";

export const metadata = { title: "التقييمات" };
const PATH = "/admin/reviews";
const TABS: [ReviewStatus, string][] = [
  ["pending", "بانتظار المراجعة"],
  ["published", "منشورة"],
  ["hidden", "مخفية"],
];

export default async function ReviewsPage({ searchParams }: { searchParams: SearchParams }) {
  const { db } = await requireAdmin("catalog");
  const sp = await searchParams;
  const status = TABS.find(([k]) => k === first(sp.status))?.[0] ?? "pending";
  const page = pageNumber(sp.page);
  const { rows, total } = await listReviews(db, status, page);
  return (
    <>
      <PageHeader title="تقييمات العملاء" sub="يقيّم العميل من صفحة طلبه بعد التوصيل، ويظهر التقييم في المتجر بعد نشرك له." />
      <Tabs label="حالة التقييم" items={TABS.map(([k, title]) => ({ title, href: withQuery(PATH, { status: k }), on: status === k }))} />
      <Stack>
        {rows.map((r) => (
          <Card key={r.id} title={<Link href={adminProductHref(r.handle)}>{r.title}</Link>} aside={<Stars rating={r.rating} className={s.stars} />}>
            {r.body && <p>{r.body}</p>}
            <Sub>
              {r.rating} من 5 · {r.name} · <Link href={`/admin/orders/${r.number}`}>{r.number}</Link> · {when(r.created_at)}
            </Sub>
            <div className={s.actions}>
              {status !== "published" && <ActionForm inline action={reviewAction} hidden={{ id: r.id, status: "published" }} submit="نشر" />}
              {status !== "hidden" && <ActionForm inline look="plain" action={reviewAction} hidden={{ id: r.id, status: "hidden" }} submit="إخفاء" />}
            </div>
          </Card>
        ))}
        {!rows.length && (
          <Card>
            <Empty>لا توجد تقييمات هنا.</Empty>
          </Card>
        )}
      </Stack>
      <Pager page={page} total={total} size={REVIEWS_PER_PAGE} href={(n) => withQuery(PATH, { status, page: n })} />
    </>
  );
}
