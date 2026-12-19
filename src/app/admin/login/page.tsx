import { redirect } from "next/navigation";
import { ROLES } from "@/domain/staff";
import { adminConfig } from "@/server/admin-auth";
import { currentAccount } from "../_lib/session";
import { ActionForm, Field } from "../_ui/form";
import { Card } from "../_ui/kit";
import { Brand } from "../_ui/Shell";
import s from "../_ui/shell.module.css";
import { loginAction } from "./actions";

export const metadata = { title: "الدخول" };

export default async function LoginPage() {
  const me = await currentAccount();
  if (me) redirect(ROLES[me.role].home);
  return (
    <main className={s.login}>
      <div>
        <Brand />
        <Card title="تسجيل الدخول">
          {adminConfig() ? (
            <ActionForm action={loginAction} submit="دخول">
              <Field label="البريد الإلكتروني">
                <input name="email" type="email" dir="ltr" autoComplete="username" required />
              </Field>
              <Field label="كلمة المرور">
                <input name="password" type="password" dir="ltr" autoComplete="current-password" required />
              </Field>
            </ActionForm>
          ) : (
            <p>
              لا يوجد حساب بعد. شغّل الأمر <code dir="ltr">npm run admin:password</code> في مجلد المشروع، ثم أعد تشغيل الموقع.
            </p>
          )}
        </Card>
      </div>
    </main>
  );
}
