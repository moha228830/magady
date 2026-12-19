"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { record } from "@/server/audit";
import { approveRescuer, rejectRescuer } from "@/server/rescuers";
import { text, type FormState } from "../../_lib/form";
import { requireAdmin } from "../../_lib/session";

const GONE = "تغيّرت حالة هذا الطلب. حدّث الصفحة.";

export async function approveAction(_: FormState, form: FormData): Promise<FormState> {
  const { db, me } = await requireAdmin("marketing");
  const id = text(form, "id");
  const code = await approveRescuer(db, id);
  if (!code) return { error: GONE };
  await record(db, me, "rescuer_yes", code);
  revalidatePath("/admin", "layout");
  redirect("/admin/rescuers?status=approved"); // where the code and its WhatsApp message are
}

export async function rejectAction(_: FormState, form: FormData): Promise<FormState> {
  const { db, me } = await requireAdmin("marketing");
  const id = text(form, "id");
  if (!(await rejectRescuer(db, id, text(form, "note").slice(0, 300)))) return { error: GONE };
  await record(db, me, "rescuer_no", id);
  revalidatePath("/admin", "layout");
  return {};
}
