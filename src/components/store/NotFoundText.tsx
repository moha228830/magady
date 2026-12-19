import Link from "next/link";
import { LogoMark } from "../Logo";
import s from "./shell.module.css";

export function NotFoundText() {
  return (
    <div className={`sv-container ${s.notFound}`}>
      <LogoMark />
      <h1>الصفحة غير موجودة</h1>
      <p>تأكد من الرابط، أو ابحث عن المنتج من أعلى الصفحة.</p>
      <Link href="/">العودة إلى الرئيسية</Link>
    </div>
  );
}
