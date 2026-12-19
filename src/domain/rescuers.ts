/** The animal rescuers' programme: its application form, checked in the browser and again on the server. */
import { EMIRATES, normalizePhone } from "./order-input.ts";

export const RESCUE_PERCENT = 10;
export const ROLES = ["منقذ فردي (متطوع)", "ملجأ / جمعية مرخصة", "مجموعة أو فريق إنقاذ غير مسجل", "دار رعاية مؤقتة (Foster)"];
export const EXPERIENCE = ["أقل من سنة", "1–3 سنوات", "أكثر من 3 سنوات"];

export const APPLICATION_FIELDS = [
  "name", "phone", "emirate", "role", "org", "licence", "experience", "animals", "kinds", "proof", "clinic", "vet", "about",
] as const;
export type ApplicationField = (typeof APPLICATION_FIELDS)[number];
export type Application = Record<ApplicationField, string>;
export type ApplicationErrors = Partial<Record<ApplicationField, string>>;

/** Shortest and longest text of each free field (0 = optional), and what to say when it is neither. */
const LENGTHS: [ApplicationField, min: number, max: number, message: string][] = [
  ["name", 3, 100, "اكتب الاسم الكامل"],
  ["org", 0, 150, "اسم الجهة طويل"],
  ["licence", 0, 80, "رقم الترخيص طويل"],
  ["kinds", 2, 150, "اكتب أنواع الحيوانات التي ترعاها"],
  ["proof", 8, 1000, "أضف رابط حساب أو صور توضح عملك في الإنقاذ"],
  ["clinic", 2, 150, "اكتب اسم العيادة التي تتعامل معها"],
  ["vet", 3, 150, "اكتب اسم الطبيب ووسيلة التواصل معه"],
  ["about", 20, 1500, "اكتب وصفاً لا يقل عن 20 حرفاً"],
];

export function validateApplication(a: Application): ApplicationErrors {
  const e: ApplicationErrors = {};
  for (const [field, min, max, message] of LENGTHS) {
    const { length } = a[field].trim();
    if (length < min || length > max) e[field] = message;
  }
  if (!normalizePhone(a.phone)) e.phone = "اكتب رقم جوال إماراتي صحيح، مثل 0501234567";
  if (!EMIRATES.includes(a.emirate)) e.emirate = "اختر الإمارة";
  if (!ROLES.includes(a.role)) e.role = "اختر صفتك";
  if (!EXPERIENCE.includes(a.experience)) e.experience = "اختر مدة الخبرة";
  if (!/^\d{1,4}$/.test(a.animals.trim())) e.animals = "اكتب عدد الحيوانات بالأرقام";
  return e;
}

export const RESCUER_STATUSES = { pending: "بانتظار المراجعة", approved: "مقبول", rejected: "مرفوض" } as const;
export type RescuerStatus = keyof typeof RESCUER_STATUSES;
