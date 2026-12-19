import { getT } from "@/i18n/server";
import { Link } from "@/i18n/client";
import { LogoMark } from "../Logo";
import s from "./shell.module.css";

export async function NotFoundText() {
  const t = await getT();
  return (
    <div className={`sv-container ${s.notFound}`}>
      <LogoMark />
      <h1>{t("الصفحة غير موجودة")}</h1>
      <p>{t("تأكد من الرابط، أو ابحث عن المنتج من أعلى الصفحة.")}</p>
      <Link href="/">{t("العودة إلى الرئيسية")}</Link>
    </div>
  );
}
