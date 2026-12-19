import { getT } from "@/i18n/server";
import type { Metadata } from "next";
import { PageHeading } from "@/components/store/Listing";
import s from "@/components/store/content-page.module.css";
import { RESCUE_PERCENT } from "@/domain/rescuers";
import { RescuerForm } from "./RescuerForm";

const TITLE = "برنامج دعم منقذي الحيوانات";
export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t(TITLE), description: t("خصم دائم {n}% لمنقذي الحيوانات والملاجئ وفرق الإنقاذ في الإمارات.", { n: RESCUE_PERCENT }) };
}

const STEPS = [
  "املأ نموذج التقديم في هذه الصفحة.",
  "نراجع بياناتك ونتحقق من عملك في الإنقاذ، وقد نتواصل معك أو مع العيادة.",
  "بعد القبول نرسل لك على واتساب كود خصم خاص برقم جوالك.",
  "اكتب الكود ورقم جوالك نفسه عند إتمام كل طلب.",
];
const TERMS = [
  "الخصم {n}% على كل المنتجات، ولا يشمل رسوم الشحن.",
  "لا يُجمع مع تخفيض المنتج: يُطبَّق الأفضل لك منهما.",
  "الكود شخصي ويعمل مع رقم جوالك فقط.",
  "يحق للمتجر إيقاف الخصم عند إساءة استخدامه أو عدم صحة البيانات.",
];

export default async function RescuersPage() {
  const t = await getT();
  return (
    <>
      <PageHeading title={t(TITLE)} crumbs={[{ title: t(TITLE) }]} />
      <div className={`sv-container ${s.text}`}>
        <p>
          <strong>{t("خصم {n}% دائم", { n: RESCUE_PERCENT })}</strong> {t("للمنقذين الأفراد والملاجئ وفرق الإنقاذ، تقديراً لما يقدمونه للحيوانات.")}
        </p>
        <h2>{t("كيف يعمل البرنامج؟")}</h2>
        <ol className={s.steps}>
          {STEPS.map((step) => (
            <li key={step}>{t(step)}</li>
          ))}
        </ol>
        <h2>{t("نموذج التقديم")}</h2>
        <RescuerForm />
        <h2>{t("شروط الخصم")}</h2>
        <ul>
          {TERMS.map((term) => (
            <li key={term}>{t(term, { n: RESCUE_PERCENT })}</li>
          ))}
        </ul>
      </div>
    </>
  );
}
