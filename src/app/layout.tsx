import type { Metadata, Viewport } from "next";
import { Manrope, Tajawal } from "next/font/google";
import { STORE_NAME, STORE_TAGLINE } from "@/domain/brand";
import { THEMES } from "@/domain/themes";
import { storeInfo } from "./_lib/store-info";
import "./globals.css";

/** Arabic text. */
const tajawal = Tajawal({
  variable: "--font-arabic",
  subsets: ["arabic"],
  weight: ["400", "500", "700", "800", "900"],
  display: "swap",
});
/** English text and every digit: it comes first in the font list, and Arabic letters fall through to Tajawal. */
const manrope = Manrope({ variable: "--font-latin", subsets: ["latin"], weight: "variable", display: "swap", adjustFontFallback: false });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL || "http://localhost:3000"),
  applicationName: STORE_NAME,
  title: { default: `${STORE_NAME} | ${STORE_TAGLINE}`, template: `%s | ${STORE_NAME}` },
  description:
    "أدوية بيطرية وأطعمة ومستلزمات للكلاب والقطط والخيول والإبل والصقور والطيور والأغنام، بتوصيل داخل الإمارات والدفع عند الاستلام.",
};
export async function generateViewport(): Promise<Viewport> {
  return { width: "device-width", initialScale: 1, themeColor: THEMES[(await storeInfo()).theme].chrome };
}

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const { theme } = await storeInfo();
  return (
    <html lang="ar" dir="rtl" data-theme={theme} className={`${tajawal.variable} ${manrope.variable}`}>
      <body>{children}</body>
    </html>
  );
}
