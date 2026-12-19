"use client";

import { usePathname } from "next/navigation";
import { LOCALE_NAMES, localeHref, plainPath, type Locale } from "@/domain/locale";
import { useLocale } from "@/i18n/client";
import { BASE } from "@/lib/base-path";

/** The same page in the other language. A full load, because the whole document changes direction. */
export function LanguageSwitch({ className }: { className?: string }) {
  const other: Locale = useLocale() === "ar" ? "en" : "ar";
  const href = BASE + localeHref(other, plainPath(usePathname()));
  return (
    <a
      href={href}
      hrefLang={other}
      lang={other}
      className={className}
      onClick={(e) => {
        e.preventDefault();
        location.assign(href + location.search + location.hash);
      }}
    >
      {LOCALE_NAMES[other]}
    </a>
  );
}
