import { mayUse, MIN_PASSWORD, ROLES } from "@/domain/staff";
import { listSessions } from "@/server/admin-auth";
import { pushPublicKey } from "@/server/push";
import { deviceName, when } from "../../_lib/format";
import { requireAdmin, sessionToken } from "../../_lib/session";
import { ActionForm, Field } from "../../_ui/form";
import { Card, Columns, Hint, Log, Message, PageHeader, Stack } from "../../_ui/kit";
import { logoutOthersAction, passwordAction } from "./actions";
import { PushToggle } from "./PushToggle";

export const metadata = { title: "حسابي" };

export default async function AccountPage() {
  const { db, me } = await requireAdmin("account");
  const [publicKey, sessions] = await Promise.all([pushPublicKey(db), listSessions(db, (await sessionToken())!)]);
  return (
    <Stack>
      <PageHeader title="حسابي" sub={[me.name, me.role !== "owner" && ROLES[me.role].label].filter(Boolean).join(" · ")} />
      {me.mustChange && <Message tone="bad">اختر كلمة مرور خاصة بك أولاً، ثم تفتح لك بقية اللوحة.</Message>}
      <Columns>
        <Card title="كلمة المرور">
          <ActionForm action={passwordAction} submit="تغيير كلمة المرور">
            <input type="hidden" name="username" autoComplete="username" value={me.email} />
            <Field label="الحالية">
              <input name="current" type="password" dir="ltr" autoComplete="current-password" required />
            </Field>
            <Field label="الجديدة" hint={`${MIN_PASSWORD} حرفاً على الأقل.`}>
              <input name="next" type="password" dir="ltr" autoComplete="new-password" minLength={MIN_PASSWORD} required />
            </Field>
            <Field label="الجديدة مرة أخرى">
              <input name="again" type="password" dir="ltr" autoComplete="new-password" required />
            </Field>
          </ActionForm>
        </Card>
        <Stack>
          {mayUse(me.role, "orders") && !me.mustChange && (
            <Card title="تنبيه الطلبات الجديدة">
              <Stack>
                <Hint>يصلك إشعار على الجهاز حتى لو كانت لوحة التحكم مغلقة. فعّله من كل جهاز تريد أن يصله.</Hint>
                <PushToggle publicKey={publicKey} />
              </Stack>
            </Card>
          )}
          <Card title="الأجهزة المسجّل دخولها بحسابك">
            <Log
              rows={sessions.map((x, i) => ({
                key: String(i),
                title: `${deviceName(x.device)}${x.current ? " (هذا الجهاز)" : ""}`,
                sub: `دخل ${when(x.created_at)}`,
              }))}
            />
            {sessions.length > 1 && <ActionForm action={logoutOthersAction} submit="إنهاء الجلسات الأخرى" look="danger" />}
          </Card>
        </Stack>
      </Columns>
    </Stack>
  );
}
