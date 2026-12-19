import { STORE_NAME } from "./brand.ts";
import { latinDigits } from "./numbers.ts";
import { isEmail } from "./staff.ts";

/** How customers reach the store. Kept in the database; an empty value means its button is not shown anywhere. */
export interface Contacts {
  /** As dialled: +9715XXXXXXXX, or a short number such as 8001234. */
  phone: string;
  /** +9715XXXXXXXX */
  whatsapp: string;
  email: string;
  address: string;
  hours: string;
  /** Licence and tax numbers, shown at the bottom of every page. */
  legal: string;
  instagram: string;
  facebook: string;
  tiktok: string;
  snapchat: string;
  x: string;
  youtube: string;
  googlePlay: string;
  appStore: string;
}
export type ContactKey = keyof Contacts;

/** The pages outside the store and the sites each one may lead to. */
export const LINKS = {
  instagram: { label: "إنستغرام", hosts: ["instagram.com"] },
  facebook: { label: "فيسبوك", hosts: ["facebook.com", "fb.com"] },
  tiktok: { label: "تيك توك", hosts: ["tiktok.com"] },
  snapchat: { label: "سناب شات", hosts: ["snapchat.com"] },
  x: { label: "إكس (تويتر)", hosts: ["x.com", "twitter.com"] },
  youtube: { label: "يوتيوب", hosts: ["youtube.com", "youtu.be"] },
  googlePlay: { label: "التطبيق على Google Play", hosts: ["play.google.com"] },
  appStore: { label: "التطبيق على App Store", hosts: ["apps.apple.com"] },
} as const satisfies Partial<Record<ContactKey, { label: string; hosts: readonly string[] }>>;
export type LinkKey = keyof typeof LINKS;
export const LINK_KEYS = Object.keys(LINKS) as LinkKey[];
export const SOCIAL_KEYS = LINK_KEYS.filter((k) => k !== "googlePlay" && k !== "appStore");

export const NO_CONTACTS: Contacts = {
  phone: "", whatsapp: "", email: "", address: "", hours: "", legal: "",
  instagram: "", facebook: "", tiktok: "", snapchat: "", x: "", youtube: "", googlePlay: "", appStore: "",
};
const CONTACT_KEYS = Object.keys(NO_CONTACTS) as ContactKey[];
const TEXT_LIMITS = { address: 200, hours: 100, legal: 300 } as const;

/** A number in any usual spelling → +countrynumber, a short UAE number as it is, or null. */
export function normalizeStorePhone(raw: string): string | null {
  const typed = latinDigits(raw).trim();
  if (/[^\d\s()+.-]/.test(typed)) return null;
  const digits = typed.replace(/\D/g, "");
  if (/^(800|600)\d{4,6}$/.test(digits)) return digits;
  const full = digits.startsWith("00") ? digits.slice(2) : digits.startsWith("0") ? `971${digits.slice(1)}` : digits;
  if (/^5\d{8}$/.test(full)) return `+971${full}`;
  return /^[1-9]\d{9,14}$/.test(full) ? `+${full}` : null;
}

function normalizeLink(raw: string, hosts: readonly string[]): string | null {
  try {
    const url = new URL(/^[a-z]+:/i.test(raw) ? raw : `https://${raw}`);
    const host = url.hostname.toLowerCase();
    const ok = url.protocol === "https:" && !url.port && !url.username && hosts.some((h) => host === h || host.endsWith(`.${h}`));
    return ok && url.href.length <= 300 ? url.href : null;
  } catch {
    return null;
  }
}

/** Checks what was typed. On a problem nothing is kept, and `error` says which field to correct. */
export function parseContacts(raw: Partial<Record<ContactKey, string>>): { contacts: Contacts } | { error: string } {
  const typed = (k: ContactKey) => (raw[k] ?? "").trim();
  const out: Contacts = { ...NO_CONTACTS };
  if (typed("phone")) {
    const phone = normalizeStorePhone(typed("phone"));
    if (!phone) return { error: "رقم الهاتف غير صحيح. مثال: 0501234567 أو 8001234" };
    out.phone = phone;
  }
  if (typed("whatsapp")) {
    const whatsapp = normalizeStorePhone(typed("whatsapp"));
    if (!whatsapp?.startsWith("+")) return { error: "رقم الواتساب غير صحيح. مثال: 0501234567" };
    out.whatsapp = whatsapp;
  }
  if (typed("email")) {
    if (!isEmail(typed("email"))) return { error: "البريد الإلكتروني غير صحيح" };
    out.email = typed("email");
  }
  for (const k of ["address", "hours", "legal"] as const) {
    if (typed(k).length > TEXT_LIMITS[k]) return { error: `اختصر النص إلى ${TEXT_LIMITS[k]} حرفاً` };
    out[k] = typed(k);
  }
  for (const k of LINK_KEYS) {
    if (!typed(k)) continue;
    const link = normalizeLink(typed(k), LINKS[k].hosts);
    if (!link) return { error: `رابط «${LINKS[k].label}» غير صحيح. يبدأ بـ https://${LINKS[k].hosts[0]}/` };
    out[k] = link;
  }
  return { contacts: out };
}

/** What the database holds, whatever version of the store wrote it. */
export const contactsFrom = (saved: unknown): Contacts => {
  const s = (saved ?? {}) as Partial<Record<string, unknown>>;
  return Object.fromEntries(CONTACT_KEYS.map((k) => [k, typeof s[k] === "string" ? s[k] : ""])) as unknown as Contacts;
};

/** Opens a chat with the store, or null when it has no WhatsApp number. */
export const whatsappUrl = (c: Contacts, text: string) =>
  c.whatsapp ? `https://wa.me/${c.whatsapp.slice(1)}?text=${encodeURIComponent(text)}` : null;
export const ASK_ABOUT_PRODUCT = `مرحباً ${STORE_NAME}، لدي استفسار عن منتج.`;
