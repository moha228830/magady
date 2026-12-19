import { RESCUE_PERCENT, RESCUER_STATUSES, type RescuerStatus } from "@/domain/rescuers";
import { listRescuers, RESCUERS_PER_PAGE, type Rescuer } from "@/server/rescuers";
import { first, pageNumber, whatsApp, when, withQuery, type SearchParams } from "../../_lib/format";
import { requireAdmin } from "../../_lib/session";
import { ActionForm, Field, More } from "../../_ui/form";
import { Card, Empty, Facts, LinkButton, PageHeader, Pager, Stack, Tabs } from "../../_ui/kit";
import { approveAction, rejectAction } from "./actions";

export const metadata = { title: "منقذو الحيوانات" };
const PATH = "/admin/rescuers";
const STATUSES = Object.keys(RESCUER_STATUSES) as RescuerStatus[];

const welcome = (r: Rescuer) =>
  `مرحباً ${r.form.name}، تم قبولك في برنامج دعم منقذي الحيوانات. كود الخصم الخاص بك (${RESCUE_PERCENT}%): ${r.code}. اكتبه مع رقم جوالك هذا عند إتمام كل طلب.`;

function Application({ r }: { r: Rescuer }) {
  return (
    <Card title={r.form.name} aside={when(r.created_at)}>
      <Facts
        rows={[
          ["الجوال", <bdi key="tel" dir="ltr">{r.phone}</bdi>],
          ["الإمارة", r.form.emirate],
          ["الصفة", r.form.role],
          ["الجهة", r.form.org],
          ["الترخيص", r.form.licence],
          ["الخبرة", r.form.experience],
          ["حيوانات في رعايته", `${r.form.animals} (${r.form.kinds})`],
          ["إثبات العمل", r.form.proof],
          ["العيادة", r.form.clinic],
          ["الطبيب", r.form.vet],
          ["الوصف", r.form.about],
          ["كود الخصم", r.code && <bdi key="code">{r.code}</bdi>],
          ["سبب الرفض", r.note],
        ]}
      />
      <Stack>
        <span />
        {r.status === "pending" && <ActionForm action={approveAction} hidden={{ id: r.id }} submit="قبول وإنشاء الكود" />}
        {r.status === "approved" && (
          <div>
            <LinkButton href={whatsApp(r.phone, welcome(r))} external>
              إرسال الكود على واتساب
            </LinkButton>
          </div>
        )}
        {r.status !== "rejected" && (
          <More title={r.status === "pending" ? "رفض الطلب" : "سحب القبول وإيقاف الكود"}>
            <ActionForm action={rejectAction} hidden={{ id: r.id }} submit="تأكيد" look="danger">
              <Field label="السبب (لك فقط)">
                <input name="note" maxLength={300} />
              </Field>
            </ActionForm>
          </More>
        )}
      </Stack>
    </Card>
  );
}

export default async function RescuersPage({ searchParams }: { searchParams: SearchParams }) {
  const { db } = await requireAdmin("marketing");
  const sp = await searchParams;
  const status = STATUSES.find((k) => k === first(sp.status)) ?? "pending";
  const page = pageNumber(sp.page);
  const { rows, total } = await listRescuers(db, status, page);
  return (
    <>
      <PageHeader title="منقذو الحيوانات" sub={`المقبول يحصل على كود خصم ${RESCUE_PERCENT}% دائم يعمل مع رقم جواله فقط.`} />
      <Tabs label="حالة الطلب" items={STATUSES.map((k) => ({ title: RESCUER_STATUSES[k], href: withQuery(PATH, { status: k }), on: status === k }))} />
      <Stack>
        {rows.map((r) => (
          <Application key={r.id} r={r} />
        ))}
        {!rows.length && (
          <Card>
            <Empty>لا توجد طلبات هنا.</Empty>
          </Card>
        )}
      </Stack>
      <Pager page={page} total={total} size={RESCUERS_PER_PAGE} href={(n) => withQuery(PATH, { status, page: n })} />
    </>
  );
}
