"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { ROLES } from "@/domain/staff";
import { BASE } from "@/lib/base-path";
import { adminConfig, login, SESSION_HOURS } from "@/server/admin-auth";
import { record } from "@/server/audit";
import { getDb } from "@/server/db";
import { visitorKey } from "@/server/rate-limit";
import { text, type FormState } from "../_lib/form";
import { COOKIE } from "../_lib/session";

export async function loginAction(_: FormState, form: FormData): Promise<FormState> {
  const conf = adminConfig();
  if (!conf) return { error: "لم يتم إعداد حساب لوحة التحكم بعد." };
  const db = await getDb();
  const head = await headers();
  const device = head.get("user-agent") ?? "";
  const password = form.get("password");
  const result = await login(db, conf, {
    email: text(form, "email"),
    password: typeof password === "string" ? password : "",
    address: visitorKey(head),
    device,
  });
  if (result === "locked") return { error: "محاولات كثيرة. انتظر 5 دقائق ثم حاول مرة أخرى." };
  if (result === "wrong") {
    await record(db, null, "login_failed", "", device);
    return { error: "البريد أو كلمة المرور غير صحيحة." };
  }
  (await cookies()).set(COOKIE, result.token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: `${BASE}/admin`,
    maxAge: SESSION_HOURS * 3600,
  });
  await record(db, result.account, "login", "", device);
  redirect(ROLES[result.account.role].home);
}
