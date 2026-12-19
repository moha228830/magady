"use server";

import { headers } from "next/headers";
import { APPLICATION_FIELDS, validateApplication, type Application, type ApplicationErrors } from "@/domain/rescuers";
import { getDb } from "@/server/db";
import { visitorKey, withinLimit } from "@/server/rate-limit";
import { applyAsRescuer } from "@/server/rescuers";

export interface ApplyState {
  done?: boolean;
  error?: string;
  fields?: ApplicationErrors;
}

export async function applyAction(_: ApplyState, form: FormData): Promise<ApplyState> {
  // a field people never see; only a program fills it in
  if (form.get("website")) return { done: true };
  const read = (k: string) => {
    const v = form.get(k);
    return typeof v === "string" ? v : "";
  };
  const application = Object.fromEntries(APPLICATION_FIELDS.map((k) => [k, read(k)])) as Application;
  const fields = validateApplication(application);
  if (Object.keys(fields).length) return { fields, error: "راجع الحقول المحددة." };
  if (read("agree") !== "on") return { error: "وافق على الإقرار أولاً." };
  const db = await getDb();
  if (!(await withinLimit(db, `rescuer:${visitorKey(await headers())}`, 5, 3600)))
    return { error: "محاولات كثيرة. انتظر ساعة ثم حاول مرة أخرى." };
  if (!(await applyAsRescuer(db, application))) return { error: "يوجد طلب سابق بنفس رقم الجوال. سنتواصل معك بخصوصه." };
  return { done: true };
}
