"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { MIN_PASSWORD, ROLES } from "@/domain/staff";
import { adminConfig, changePassword, logoutOthers } from "@/server/admin-auth";
import { record } from "@/server/audit";
import { addPushTarget, parsePushTarget, removePushTarget } from "@/server/push";
import type { FormState } from "../../_lib/form";
import { requireAdmin, sessionToken } from "../../_lib/session";

export async function passwordAction(_: FormState, form: FormData): Promise<FormState> {
  const { db, me } = await requireAdmin("account");
  // as typed: a space can be part of a password
  const [current, next, again] = ["current", "next", "again"].map((k) => String(form.get(k) ?? ""));
  if (next.length < MIN_PASSWORD || next.length > 200) return { error: `كلمة المرور الجديدة ${MIN_PASSWORD} حرفاً على الأقل.` };
  if (next !== again) return { error: "كلمتا المرور الجديدتان غير متطابقتين." };
  if (next === current) return { error: "اختر كلمة مرور مختلفة عن الحالية." };
  const result = await changePassword(db, adminConfig()!, { account: me, token: (await sessionToken())!, current, next });
  if (result === "wrong") return { error: "كلمة المرور الحالية غير صحيحة." };
  if (result === "locked") return { error: "محاولات كثيرة. انتظر 5 دقائق ثم حاول مرة أخرى." };
  await record(db, me, "password");
  if (me.mustChange) {
    revalidatePath("/admin", "layout"); // the menu was locked until now
    redirect(ROLES[me.role].home);
  }
  revalidatePath("/admin/account");
  return { ok: "تم تغيير كلمة المرور، وخرجت الأجهزة الأخرى من حسابك." };
}

export async function logoutOthersAction(): Promise<FormState> {
  const { db, me } = await requireAdmin("account");
  const n = await logoutOthers(db, (await sessionToken())!);
  await record(db, me, "logout_others", "", String(n));
  revalidatePath("/admin/account");
  return { ok: `تم إنهاء ${n} جلسة.` };
}

/** Registers this browser for new-order alerts. */
export async function pushOnAction(subscription: string): Promise<boolean> {
  const { db, me } = await requireAdmin("orders");
  const target = parsePushTarget(String(subscription));
  if (!target) return false;
  await addPushTarget(db, target, me.id);
  return true;
}
export async function pushOffAction(endpoint: string) {
  const { db } = await requireAdmin("account");
  await removePushTarget(db, String(endpoint));
}
