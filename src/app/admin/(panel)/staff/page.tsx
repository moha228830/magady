import { ROLES, STAFF_ROLES, type StaffRole } from "@/domain/staff";
import { listStaff, type StaffRow } from "@/server/staff";
import { when } from "../../_lib/format";
import { requireAdmin } from "../../_lib/session";
import { ActionForm, Field, More } from "../../_ui/form";
import { Badge, Card, Empty, Facts, Hint, PageHeader, Split, Stack } from "../../_ui/kit";
import { activeAction, createStaffAction, removeAction, resetAction, roleAction } from "./actions";

export const metadata = { title: "الموظفون" };

const RoleSelect = ({ value }: { value?: StaffRole }) => (
  <Field label="الصلاحية">
    <select name="role" defaultValue={value ?? "orders"}>
      {STAFF_ROLES.map((r) => (
        <option key={r} value={r}>
          {`${ROLES[r].label}: ${ROLES[r].about}`}
        </option>
      ))}
    </select>
  </Field>
);

function Person({ p }: { p: StaffRow }) {
  const hidden = { id: p.id };
  return (
    <Card title={p.name} aside={p.active ? <Badge tone="good">يعمل</Badge> : <Badge tone="idle">متوقف</Badge>}>
      <Stack>
        <Facts
          rows={[
            ["البريد", <bdi key="email">{p.email}</bdi>],
            ["الصلاحية", ROLES[p.role].label],
            ["آخر دخول", p.last_login ? when(p.last_login) : "لم يدخل بعد"],
            ["كلمة المرور", p.must_change && "ما زالت الأولى، سيغيّرها عند الدخول"],
          ]}
        />
        <More title="إدارة الحساب">
          <Stack>
            <ActionForm action={roleAction} hidden={hidden} submit="حفظ الصلاحية" look="plain">
              <RoleSelect key={p.role} value={p.role} />
            </ActionForm>
            <ActionForm action={resetAction} hidden={hidden} submit="كلمة مرور جديدة" look="plain">
              <Hint>إذا نسيها. القديمة تتوقف ويخرج من كل الأجهزة.</Hint>
            </ActionForm>
            <ActionForm
              action={activeAction}
              hidden={{ ...hidden, on: p.active ? "no" : "yes" }}
              submit={p.active ? "إيقاف الحساب" : "تشغيل الحساب"}
              look={p.active ? "danger" : "plain"}
            />
            <ActionForm action={removeAction} hidden={hidden} submit="حذف الحساب نهائياً" look="danger">
              <Hint>ما فعله يبقى في سجل النشاط.</Hint>
            </ActionForm>
          </Stack>
        </More>
      </Stack>
    </Card>
  );
}

export default async function StaffPage() {
  const { db } = await requireAdmin("staff");
  const staff = await listStaff(db);
  return (
    <>
      <PageHeader title="الموظفون" sub="لكل موظف حساب خاص به، وما يفعله يُسجَّل باسمه." />
      <Split>
        <Stack>
          {staff.map((p) => (
            <Person key={p.id} p={p} />
          ))}
          {!staff.length && (
            <Card>
              <Empty>لا يوجد موظفون بعد. أضف أول موظف من النموذج.</Empty>
            </Card>
          )}
        </Stack>
        <Card title="موظف جديد">
          <ActionForm action={createStaffAction} submit="إنشاء الحساب">
            <Field label="الاسم">
              <input name="name" maxLength={80} autoComplete="off" required />
            </Field>
            <Field label="البريد الإلكتروني" hint="يكتبه عند الدخول. لا نرسل إليه شيئاً.">
              <input name="email" type="email" dir="ltr" autoComplete="off" required />
            </Field>
            <RoleSelect />
          </ActionForm>
        </Card>
      </Split>
    </>
  );
}
