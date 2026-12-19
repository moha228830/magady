import type { Metadata, Viewport } from "next";
import { Cairo } from "next/font/google";
import "./globals.css";

// Same family and weight range the source loads from Google Fonts (Cairo 200..1000).
const cairo = Cairo({
  variable: "--font-cairo",
  subsets: ["arabic", "latin"],
  weight: "variable",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL || "http://localhost:3000"),
  title: { default: "شوبيفيت | السوق البيطري في ايدك", template: "%s | شوبيفيت" },
  description:
    "شوبيفيت متخصص في بيع الأدوية البيطرية والمستلزمات والمطهرات ومبيدات الحشرات لكل الحيوانات من خيول، إبل،أبقار، أغنام، طيور، صقور، حمام، عصافير، دواجن، كلاب وقطط",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0f7a3e",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ar" dir="rtl" className={cairo.variable}>
      <body>{children}</body>
    </html>
  );
}
