import type { Db } from "./db.ts";

/** What can appear in the activity log. Never put passwords or customer details in it. */
export const AUDIT_LABELS = {
  login: "دخول للوحة",
  login_failed: "محاولة دخول فاشلة",
  logout: "خروج",
  logout_others: "إنهاء الأجهزة الأخرى",
  order_status: "تغيير حالة طلب",
  order_paid: "تحصيل مبلغ",
  order_note: "ملاحظة على طلب",
  price: "تغيير سعر",
  stock: "تعديل كمية",
  stock_sheet: "رفع ملف كميات",
  hide: "إخفاء منتج",
  show: "إظهار منتج",
  discount_new: "كود خصم جديد",
  discount_on: "تشغيل كود خصم",
  discount_off: "إيقاف كود خصم",
  rescuer_yes: "قبول منقذ",
  rescuer_no: "رفض منقذ",
  review: "مراجعة تقييم",
  settings: "تعديل الإعدادات",
  export: "تنزيل ملف بيانات",
} as const;
export type AuditAction = keyof typeof AUDIT_LABELS;
export const isAuditAction = (v: unknown): v is AuditAction => typeof v === "string" && Object.hasOwn(AUDIT_LABELS, v);

export async function record(db: Db, what: AuditAction, target = "", detail = "") {
  await db.query("INSERT INTO admin_log (what, target, detail) VALUES ($1, $2, $3)", [what, target.slice(0, 300), detail.slice(0, 500)]);
}

export const LOG_PER_PAGE = 50;
export interface LogRow {
  id: string;
  what: AuditAction;
  target: string;
  detail: string;
  at: Date;
}
export async function listLog(db: Db, what: AuditAction | undefined, page: number) {
  const where = "($1::text IS NULL OR what = $1::text)";
  const [{ n }] = await db.query<{ n: number }>(`SELECT count(*)::int AS n FROM admin_log WHERE ${where}`, [what ?? null]);
  const rows = await db.query<LogRow>(
    `SELECT id::text, what, target, detail, at FROM admin_log WHERE ${where}
     ORDER BY admin_log.id DESC LIMIT ${LOG_PER_PAGE} OFFSET $2`,
    [what ?? null, (page - 1) * LOG_PER_PAGE],
  );
  return { rows, total: n };
}
