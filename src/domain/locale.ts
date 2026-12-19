/** The store's languages. Arabic keeps the plain addresses, English lives under /en. */
export const LOCALES = ["ar", "en"] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "ar";
export const LOCALE_NAMES: Record<Locale, string> = { ar: "العربية", en: "English" };

export const isLocale = (value: unknown): value is Locale => (LOCALES as readonly unknown[]).includes(value);
export const dirOf = (locale: Locale) => (locale === "ar" ? "rtl" : "ltr");

/** An address of the store in one language. Addresses elsewhere, anchors and the dashboard stay as they are. */
export function localeHref(locale: Locale, href: string): string {
  if (locale === DEFAULT_LOCALE || !href.startsWith("/") || href.startsWith("//") || href.startsWith("/admin")) return href;
  if (href === `/${locale}` || href.startsWith(`/${locale}/`)) return href;
  return href === "/" ? `/${locale}` : `/${locale}${href}`;
}

/** The address without its language prefix. */
export function plainPath(pathname: string): string {
  const [, first] = pathname.split("/");
  return isLocale(first) ? pathname.slice(first.length + 1) || "/" : pathname;
}
