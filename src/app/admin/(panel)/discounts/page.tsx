import { formatFils } from "@/domain/numbers";
import { DISCOUNTS_PER_PAGE, listDiscounts, type Discount } from "@/server/discounts";
import { count, pageNumber, withQuery, type SearchParams } from "../../_lib/format";
import { requireAdmin } from "../../_lib/session";
import { ActionForm, Check, Field, FieldGrid } from "../../_ui/form";
import { Badge, Card, Empty, PageHeader, Pager, Split, Sub, Table } from "../../_ui/kit";
import { activeAction, createAction } from "./actions";

export const metadata = { title: "أكواد الخصم" };

/** The conditions of a code in one line. */
const rules = (d: Discount) =>
  [
    d.min_fils > 0 && `سلة من ${formatFils(d.min_fils)}`,
    d.once && "مرة لكل عميل",
    d.phone && `لرقم ${d.phone.slice(1)}`,
    d.ends_on && `حتى ${d.ends_on}`,
    d.kind === "percent" && d.combines && "يُجمع مع التخفيضات",
  ]
    .filter(Boolean)
    .join(" · ");

function State({ d }: { d: Discount }) {
  if (!d.active) return <Badge tone="idle">متوقف</Badge>;
  if (d.expired) return <Badge tone="warn">منتهي</Badge>;
  if (d.max_uses != null && d.uses >= d.max_uses) return <Badge tone="warn">استُنفد</Badge>;
  return <Badge tone="good">يعمل</Badge>;
}

export default async function DiscountsPage({ searchParams }: { searchParams: SearchParams }) {
  const { db } = await requireAdmin("marketing");
  const page = pageNumber((await searchParams).page);
  const { rows, total } = await listDiscounts(db, page);
  return (
    <>
      <PageHeader title="أكواد الخصم" sub="يكتبها العميل عند إتمام الطلب. لا تشمل رسوم الشحن." />
      <Split>
        <Card title={`الأكواد (${count(total)})`}>
          {rows.length ? (
            <Table
              head={["الكود", "الخصم", "الاستخدام", "المبيعات", "الحالة", "تغيير"]}
              rows={rows.map((d) => ({
                key: d.code,
                cells: [
                  <span key="code">
                    <strong>
                      <bdi>{d.code}</bdi>
                    </strong>
                    <Sub>{[rules(d), d.note].filter(Boolean).join(" · ")}</Sub>
                  </span>,
                  d.kind === "percent" ? `${d.value}%` : formatFils(d.value),
                  d.max_uses == null ? count(d.uses) : `${d.uses} من ${d.max_uses}`,
                  <span key="sales">
                    {formatFils(d.sales)}
                    <Sub>خصومات {formatFils(d.given)}</Sub>
                  </span>,
                  <State key="state" d={d} />,
                  <ActionForm
                    key="switch"
                    inline
                    look="plain"
                    action={activeAction}
                    hidden={{ code: d.code, on: d.active ? "no" : "yes" }}
                    submit={d.active ? "إيقاف" : "تشغيل"}
                  />,
                ],
              }))}
            />
          ) : (
            <Empty>لا توجد أكواد بعد. أنشئ أول كود من النموذج.</Empty>
          )}
          <Pager page={page} total={total} size={DISCOUNTS_PER_PAGE} href={(n) => withQuery("/admin/discounts", { page: n })} />
        </Card>
        <Card title="كود جديد">
          <ActionForm action={createAction} submit="إنشاء الكود">
            <Field label="الكود">
              <input name="code" dir="ltr" maxLength={30} placeholder="WELCOME10" required />
            </Field>
            <FieldGrid>
              <Field label="النوع">
                <select name="kind">
                  <option value="percent">نسبة %</option>
                  <option value="fixed">مبلغ بالدرهم</option>
                </select>
              </Field>
              <Field label="القيمة">
                <input name="value" inputMode="decimal" dir="ltr" placeholder="10" required />
              </Field>
              <Field label="أقل سلة (درهم)">
                <input name="min" inputMode="decimal" dir="ltr" placeholder="بلا حد" />
              </Field>
              <Field label="مرات الاستخدام">
                <input name="uses" inputMode="numeric" dir="ltr" placeholder="بلا حد" />
              </Field>
              <Field label="آخر يوم">
                <input name="ends" type="date" />
              </Field>
              <Field label="لرقم جوال واحد">
                <input name="phone" type="tel" dir="ltr" placeholder="05x" />
              </Field>
            </FieldGrid>
            <Check name="once" label="مرة واحدة لكل رقم جوال" />
            <Check name="combines" label="النسبة تُضاف فوق تخفيض المنتج. بدونها يُطبَّق الأفضل للعميل فقط." />
            <Field label="ملاحظة لك (اختياري)">
              <input name="note" maxLength={200} />
            </Field>
          </ActionForm>
        </Card>
      </Split>
    </>
  );
}
