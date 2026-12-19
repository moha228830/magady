"use server";

import { revalidatePath } from "next/cache";
import { formatFils, parseFils } from "@/domain/numbers";
import { logoutOthers } from "@/server/admin-auth";
import { setShippingFils } from "@/server/admin-orders";
import { record } from "@/server/audit";
import { addPushTarget, parsePushTarget, removePushTarget } from "@/server/push";
import { text, type FormState } from "../../_lib/form";
import { requireAdmin, sessionToken } from "../../_lib/session";

export async function shippingAction(_: FormState, form: FormData): Promise<FormState> {
  const db = await requireAdmin();
  const fixed = text(form, "mode") === "fixed";
  const fils = fixed ? parseFils(text(form, "shipping")) : null;
  if (fixed && fils == null) return { error: "اكتب مبلغاً صحيحاً، مثل 25 أو 25.50" };
  await setShippingFils(db, fils);
  await record(db, "settings", "رسوم الشحن", fils == null ? "تتحدد عند التأكيد" : formatFils(fils));
  revalidatePath("/admin/settings");
  return { ok: "تم الحفظ. يُطبَّق على الطلبات الجديدة." };
}

export async function logoutOthersAction(): Promise<FormState> {
  const db = await requireAdmin();
  const n = await logoutOthers(db, (await sessionToken())!);
  await record(db, "logout_others", "", String(n));
  revalidatePath("/admin/settings");
  return { ok: `تم إنهاء ${n} جلسة.` };
}

/** Registers this browser for new-order alerts. */
export async function pushOnAction(subscription: string): Promise<boolean> {
  const db = await requireAdmin();
  const target = parsePushTarget(String(subscription));
  if (!target) return false;
  await addPushTarget(db, target);
  return true;
}
export async function pushOffAction(endpoint: string) {
  await removePushTarget(await requireAdmin(), String(endpoint));
}
