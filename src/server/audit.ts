import type { Db } from "./db.ts";

/** What can appear in the activity log. Never put passwords or customer details in it. */
export const AUDIT_LABELS = {
  login: "دخول للوحة",
  login_failed: "محاولة دخول فاشلة",
  logout: "خروج",
  logout_others: "إنهاء الأجهزة الأخرى",
  password: "تغيير كلمة المرور",
  order_new: "طلب من اللوحة",
  order_delivery: "تعديل بيانات توصيل",
  order_status: "تغيير حالة طلب",
  order_paid: "تحصيل مبلغ",
  order_note: "ملاحظة على طلب",
  price: "تغيير سعر",
  stock: "تعديل كمية",
  stock_sheet: "رفع ملف كميات",
  product_new: "منتج جديد",
  product_edit: "تعديل بيانات منتج",
  product_delete: "حذف منتج",
  hide: "إخفاء منتج",
  show: "إظهار منتج",
  collection_new: "قسم جديد",
  collection_edit: "تعديل قسم",
  collection_delete: "حذف قسم",
  discount_new: "كود خصم جديد",
  discount_on: "تشغيل كود خصم",
  discount_off: "إيقاف كود خصم",
  rescuer_yes: "قبول منقذ",
  rescuer_no: "رفض منقذ",
  review: "مراجعة تقييم",
  settings: "تعديل الإعدادات",
  brand: "تعديل الهوية والتواصل",
  page: "تعديل صفحة",
  staff_new: "موظف جديد",
  staff_edit: "تعديل حساب موظف",
  staff_delete: "حذف حساب موظف",
  export: "تنزيل ملف بيانات",
} as const;
export type AuditAction = keyof typeof AUDIT_LABELS;
export const isAuditAction = (v: unknown): v is AuditAction => typeof v === "string" && Object.hasOwn(AUDIT_LABELS, v);

/** `who`: the signed-in account, or null when nobody is (a refused sign-in). */
export async function record(db: Db, who: { name: string } | null, what: AuditAction, target = "", detail = "") {
  await db.query("INSERT INTO admin_log (who, what, target, detail) VALUES ($1, $2, $3, $4)", [
    who?.name ?? "", what, target.slice(0, 300), detail.slice(0, 500),
  ]);
}

export const LOG_PER_PAGE = 50;
export interface LogRow {
  id: string;
  who: string;
  what: AuditAction;
  target: string;
  detail: string;
  /** The product's name when the entry is about one. */
  product: string | null;
  at: Date;
}
export async function listLog(db: Db, what: AuditAction | undefined, page: number) {
  const where = "($1::text IS NULL OR what = $1::text)";
  const [{ n }] = await db.query<{ n: number }>(`SELECT count(*)::int AS n FROM admin_log WHERE ${where}`, [what ?? null]);
  const rows = await db.query<LogRow>(
    `SELECT id::text, who, what, target, detail, at,
       (SELECT title FROM products WHERE handle = target) AS product
     FROM admin_log WHERE ${where}
     ORDER BY admin_log.id DESC LIMIT ${LOG_PER_PAGE} OFFSET $2`,
    [what ?? null, (page - 1) * LOG_PER_PAGE],
  );
  return { rows, total: n };
}
