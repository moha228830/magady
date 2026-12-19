import { redirect } from "next/navigation";
import { adminConfig } from "@/server/admin-auth";
import s from "../admin.module.css";
import { LoginForm } from "../forms";
import { isAdmin } from "../session";

export default async function LoginPage() {
  if (await isAdmin()) redirect("/admin");
  return (
    <main className={`${s.shell} ${s.login}`}>
      <div className={s.card}>
        <h1>لوحة تحكم شوبيفيت</h1>
        {adminConfig() ? (
          <LoginForm />
        ) : (
          <p>
            لسه مفيش حساب. شغّل الأمر <code dir="ltr">npm run admin:password</code> في مجلد المشروع، وبعدها أعد تشغيل الموقع.
          </p>
        )}
      </div>
    </main>
  );
}
