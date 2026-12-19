import { Manrope, Tajawal } from "next/font/google";

/** Arabic text. */
const tajawal = Tajawal({
  variable: "--font-arabic",
  subsets: ["arabic"],
  weight: ["400", "500", "700", "800", "900"],
  display: "swap",
});
/** English text and every digit: it comes first in the font list, and Arabic letters fall through to Tajawal. */
const manrope = Manrope({ variable: "--font-latin", subsets: ["latin"], weight: "variable", display: "swap", adjustFontFallback: false });

export const fontClasses = `${tajawal.variable} ${manrope.variable}`;
