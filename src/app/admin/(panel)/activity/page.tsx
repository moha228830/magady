import { getCard } from "@/lib/catalog";
import { AUDIT_LABELS, isAuditAction, listLog, LOG_PER_PAGE, type AuditAction, type LogRow } from "@/server/audit";
import { count, deviceName, first, pageNumber, when, withQuery, type SearchParams } from "../../_lib/format";
import { requireAdmin } from "../../_lib/session";
import { Field } from "../../_ui/form";
import { Badge, Card, Empty, FilterForm, PageHeader, Pager, Table } from "../../_ui/kit";

export const metadata = { title: "سجل النشاط" };
const PATH = "/admin/activity";
const ABOUT_PRODUCT: AuditAction[] = ["price", "stock", "hide", "show"];

const targetOf = (r: LogRow) => (ABOUT_PRODUCT.includes(r.what) && getCard(r.target)?.t) || r.target || "—";
const detailOf = (r: LogRow) => (r.what === "login" || r.what === "login_failed" ? deviceName(r.detail) : r.detail || "—");

export default async function ActivityPage({ searchParams }: { searchParams: SearchParams }) {
  const db = await requireAdmin();
  const sp = await searchParams;
  const raw = first(sp.what);
  const what = isAuditAction(raw) ? raw : undefined;
  const page = pageNumber(sp.page);
  const { rows, total } = await listLog(db, what, page);
  return (
    <>
      <PageHeader title="سجل النشاط" sub={`${count(total)} حركة`} />
      <FilterForm path={PATH}>
        <Field label="النوع">
          <select name="what" defaultValue={what ?? ""}>
            <option value="">الكل</option>
            {Object.entries(AUDIT_LABELS).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </select>
        </Field>
      </FilterForm>
      <Card>
        {rows.length ? (
          <Table
            head={["الحركة", "على", "التفاصيل", "الوقت"]}
            rows={rows.map((r) => ({
              key: r.id,
              cells: [
                r.what === "login_failed" ? <Badge key="what" tone="bad">{AUDIT_LABELS[r.what]}</Badge> : AUDIT_LABELS[r.what],
                <bdi key="target">{targetOf(r)}</bdi>,
                detailOf(r),
                when(r.at),
              ],
            }))}
          />
        ) : (
          <Empty>لا توجد حركات هنا.</Empty>
        )}
        <Pager page={page} total={total} size={LOG_PER_PAGE} href={(n) => withQuery(PATH, { what, page: n })} />
      </Card>
    </>
  );
}
