import type { Metadata } from "next";
import { StoreShell } from "@/components/store/StoreShell";
import { STORE_NAME, STORE_TAGLINE } from "@/domain/brand";
import { dirOf, LOCALES } from "@/domain/locale";
import { LocaleProvider } from "@/i18n/client";
import { getLocale } from "@/i18n/server";
import { translator } from "@/i18n/translate";
import { fontClasses } from "../fonts";
import { storeInfo } from "../_lib/store-info";
import "../globals.css";

export { generateViewport } from "../_lib/viewport";

export const generateStaticParams = () => LOCALES.map((lang) => ({ lang }));

export async function generateMetadata(): Promise<Metadata> {
  const t = translator(await getLocale());
  const tagline = t(STORE_TAGLINE);
  return {
    metadataBase: new URL(process.env.SITE_URL || "http://localhost:3000"),
    applicationName: STORE_NAME,
    title: { default: `${STORE_NAME} | ${tagline}`, template: `%s | ${STORE_NAME}` },
    description: t("أدوية بيطرية وأطعمة ومستلزمات للكلاب والقطط والخيول والإبل والصقور والطيور والأغنام، بتوصيل داخل الإمارات والدفع عند الاستلام."),
  };
}

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const locale = await getLocale();
  const { theme, contacts } = await storeInfo();
  return (
    <html lang={locale} dir={dirOf(locale)} data-theme={theme} className={fontClasses}>
      <body>
        <LocaleProvider locale={locale}>
          <StoreShell contacts={contacts}>{children}</StoreShell>
        </LocaleProvider>
      </body>
    </html>
  );
}
