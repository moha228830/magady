"use server";

import { revalidatePath } from "next/cache";
import { record } from "@/server/audit";
import { forgetLive } from "@/server/live-catalog";
import { setReviewStatus } from "@/server/reviews";
import { text, type FormState } from "../../_lib/form";
import { requireAdmin } from "../../_lib/session";

export async function reviewAction(_: FormState, form: FormData): Promise<FormState> {
  const { db, me } = await requireAdmin("catalog");
  const [id, status] = [text(form, "id"), text(form, "status")];
  if ((status !== "published" && status !== "hidden") || !(await setReviewStatus(db, id, status))) return { error: "التقييم غير موجود." };
  await record(db, me, "review", id, status === "published" ? "نشر" : "إخفاء");
  forgetLive();
  revalidatePath("/admin", "layout");
  return {};
}
