import { plainFils } from "@/domain/numbers";
import { adminConfig, listSessions } from "@/server/admin-auth";
import { getShippingFils } from "@/server/orders";
import { pushPublicKey } from "@/server/push";
import { deviceName, when } from "../../_lib/format";
import { requireAdmin, sessionToken } from "../../_lib/session";
import { ActionForm, Check, Field } from "../../_ui/form";
import { Card, Columns, Hint, Log, PageHeader, Stack } from "../../_ui/kit";
import { logoutOthersAction, shippingAction } from "./actions";
import { PushToggle } from "./PushToggle";

export const metadata = { title: "الإعدادات" };

export default async function SettingsPage() {
  const db = await requireAdmin();
  const [fils, publicKey, sessions] = await Promise.all([
    getShippingFils(db),
    pushPublicKey(db),
    listSessions(db, adminConfig()!, (await sessionToken())!),
  ]);
  return (
    <>
      <PageHeader title="الإعدادات" />
      <Columns>
        <Stack>
          <Card title="رسوم الشحن">
            <ActionForm action={shippingAction} submit="حفظ">
              <Check type="radio" name="mode" value="later" on={fils == null} label="تُحدَّد مع العميل عند تأكيد كل طلب" />
              <Check type="radio" name="mode" value="fixed" on={fils != null} label="مبلغ ثابت لكل الإمارات" />
              <Field label="المبلغ الثابت (درهم)">
                <input name="shipping" inputMode="decimal" dir="ltr" defaultValue={plainFils(fils)} placeholder="25" />
              </Field>
            </ActionForm>
          </Card>
          <Card title="تنبيه الطلبات الجديدة">
            <Stack>
              <Hint>يصلك إشعار على الجهاز حتى لو كانت لوحة التحكم مغلقة. فعّله من كل جهاز تريد أن يصله.</Hint>
              <PushToggle publicKey={publicKey} />
            </Stack>
          </Card>
        </Stack>
        <Card title="الأجهزة المسجّل دخولها">
          <Log
            rows={sessions.map((x, i) => ({
              key: String(i),
              title: `${deviceName(x.device)}${x.current ? " (هذا الجهاز)" : ""}`,
              sub: `دخل ${when(x.created_at)}`,
            }))}
          />
          {sessions.length > 1 && <ActionForm action={logoutOthersAction} submit="إنهاء الجلسات الأخرى" look="danger" />}
          <Hint>
            لتغيير كلمة المرور شغّل <code dir="ltr">npm run admin:password</code> ثم أعد تشغيل الموقع. تنتهي كل الجلسات تلقائياً.
          </Hint>
        </Card>
      </Columns>
    </>
  );
}
