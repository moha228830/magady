"use client";

import NextLink from "next/link";
import { useRouter as useNextRouter } from "next/navigation";
import { createContext, useContext, useMemo, type ComponentProps } from "react";
import { DEFAULT_LOCALE, localeHref, type Locale } from "@/domain/locale";
import { translator } from "./translate";

const LocaleContext = createContext<Locale>(DEFAULT_LOCALE);

export function LocaleProvider({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  return <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>;
}

export const useLocale = () => useContext(LocaleContext);

export function useT() {
  const locale = useLocale();
  return useMemo(() => translator(locale), [locale]);
}

/** next/link that stays in the visitor's language. */
export function Link({ href, ...rest }: Omit<ComponentProps<typeof NextLink>, "href"> & { href: string }) {
  return <NextLink href={localeHref(useLocale(), href)} {...rest} />;
}

export function useRouter() {
  const router = useNextRouter();
  const locale = useLocale();
  return useMemo(
    () => ({
      ...router,
      push: (href: string, options?: Parameters<typeof router.push>[1]) => router.push(localeHref(locale, href), options),
      replace: (href: string, options?: Parameters<typeof router.replace>[1]) => router.replace(localeHref(locale, href), options),
    }),
    [router, locale],
  );
}
