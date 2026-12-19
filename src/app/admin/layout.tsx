import type { Metadata } from "next";
import { fontClasses } from "../fonts";
import { storeInfo } from "../_lib/store-info";
import theme from "./_ui/theme.module.css";
import "../globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL || "http://localhost:3000"),
  title: { default: "لوحة التحكم", template: "%s | لوحة التحكم" },
  robots: { index: false, follow: false },
  referrer: "same-origin",
  manifest: "/admin/manifest.webmanifest",
};

export { generateViewport } from "../_lib/viewport";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl" data-theme={(await storeInfo()).theme} className={fontClasses}>
      <body>
        <div className={theme.theme}>{children}</div>
      </body>
    </html>
  );
}
