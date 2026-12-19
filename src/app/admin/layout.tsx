import type { Metadata } from "next";
import theme from "./_ui/theme.module.css";

export const metadata: Metadata = {
  title: { default: "لوحة التحكم", template: "%s | لوحة التحكم" },
  robots: { index: false, follow: false },
  referrer: "same-origin",
  manifest: "/admin/manifest.webmanifest",
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <div className={theme.theme}>{children}</div>;
}
