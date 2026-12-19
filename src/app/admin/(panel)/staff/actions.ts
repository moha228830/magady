"use server";

import { revalidatePath } from "next/cache";
import { normalizeSpaces } from "@/domain/numbers";
import { isEmail, isStaffRole, ROLES } from "@/domain/staff";
import { record } from "@/server/audit";
import { createStaff, removeStaff, resetStaffPassword, setStaffActive, setStaffRole } from "@/server/staff";
import { text, type FormState } from "../../_lib/form";
import { requireAdmin } from "../../_lib/session";

const GONE = { error: "الحساب غير موجود." };
const handOver = (password: string): FormState => ({
  ok: "انسخ كلمة المرور الأولى الآن وسلّمها له، فلن تظهر مرة أخرى. سيُطلب منه تغييرها عند أول دخول.",
  copy: password,
});
/** A form field is untrusted: the database expects a number here. */
const staffId = (form: FormData) => text(form, "id").match(/^\d{1,15}$/)?.[0] ?? "0";

export async function createStaffAction(_: FormState, form: FormData): Promise<FormState> {
  const { db, me } = await requireAdmin("staff");
  const [name, email, role] = [normalizeSpaces(text(form, "name")), text(form, "email").toLowerCase(), text(form, "role")];
  if (name.length < 2 || name.length > 80) return { error: "اكتب اسم الموظف." };
  if (!isEmail(email)) return { error: "اكتب بريداً إلكترونياً صحيحاً." };
  if (!isStaffRole(role)) return { error: "اختر الصلاحية." };
  const password = email === me.email ? null : await createStaff(db, { name, email, role });
  if (!password) return { error: "هذا البريد له حساب بالفعل." };
  await record(db, me, "staff_new", name, ROLES[role].label);
  revalidatePath("/admin/staff");
  return handOver(password);
}

export async function roleAction(_: FormState, form: FormData): Promise<FormState> {
  const { db, me } = await requireAdmin("staff");
  const role = text(form, "role");
  if (!isStaffRole(role)) return { error: "اختر الصلاحية." };
  const name = await setStaffRole(db, staffId(form), role);
  if (!name) return GONE;
  await record(db, me, "staff_edit", name, ROLES[role].label);
  revalidatePath("/admin/staff");
  return { ok: "تم." };
}

export async function activeAction(_: FormState, form: FormData): Promise<FormState> {
  const { db, me } = await requireAdmin("staff");
  const on = text(form, "on") === "yes";
  const name = await setStaffActive(db, staffId(form), on);
  if (!name) return GONE;
  await record(db, me, "staff_edit", name, on ? "تشغيل الحساب" : "إيقاف الحساب");
  revalidatePath("/admin/staff");
  return { ok: on ? "الحساب يعمل الآن." : "توقف الحساب وخرج من كل الأجهزة." };
}

export async function resetAction(_: FormState, form: FormData): Promise<FormState> {
  const { db, me } = await requireAdmin("staff");
  const r = await resetStaffPassword(db, staffId(form));
  if (!r) return GONE;
  await record(db, me, "staff_edit", r.name, "كلمة مرور جديدة");
  revalidatePath("/admin/staff");
  return handOver(r.password);
}

export async function removeAction(_: FormState, form: FormData): Promise<FormState> {
  const { db, me } = await requireAdmin("staff");
  const name = await removeStaff(db, staffId(form));
  if (!name) return GONE;
  await record(db, me, "staff_delete", name);
  revalidatePath("/admin/staff");
  return { ok: "تم الحذف." };
}
