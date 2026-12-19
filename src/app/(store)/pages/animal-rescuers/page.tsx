import type { Metadata } from "next";
import { PageHeading } from "@/components/sites/shopivet/Listing";
import s from "@/components/sites/shopivet/content-page.module.css";
import { RESCUE_PERCENT } from "@/domain/rescuers";
import { RescuerForm } from "./RescuerForm";

const TITLE = "برنامج دعم منقذي الحيوانات";
export const metadata: Metadata = {
  title: TITLE,
  description: `خصم دائم ${RESCUE_PERCENT}% لمنقذي الحيوانات والملاجئ وفرق الإنقاذ في الإمارات.`,
};

const STEPS = [
  "املأ نموذج التقديم في هذه الصفحة.",
  "نراجع بياناتك ونتحقق من عملك في الإنقاذ، وقد نتواصل معك أو مع العيادة.",
  "بعد القبول نرسل لك على واتساب كود خصم خاص برقم جوالك.",
  "اكتب الكود ورقم جوالك نفسه عند إتمام كل طلب.",
];
const TERMS = [
  `الخصم ${RESCUE_PERCENT}% على كل المنتجات، ولا يشمل رسوم الشحن.`,
  "لا يُجمع مع تخفيض المنتج: يُطبَّق الأفضل لك منهما.",
  "الكود شخصي ويعمل مع رقم جوالك فقط.",
  "يحق للمتجر إيقاف الخصم عند إساءة استخدامه أو عدم صحة البيانات.",
];

export default function RescuersPage() {
  return (
    <>
      <PageHeading title={TITLE} crumbs={[{ title: TITLE }]} />
      <div className={`sv-container ${s.text}`}>
        <p>
          <strong>خصم {RESCUE_PERCENT}% دائم</strong> للمنقذين الأفراد والملاجئ وفرق الإنقاذ، تقديراً لما يقدمونه للحيوانات.
        </p>
        <h2>كيف يعمل البرنامج؟</h2>
        <ol className={s.steps}>
          {STEPS.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ol>
        <h2>نموذج التقديم</h2>
        <RescuerForm />
        <h2>شروط الخصم</h2>
        <ul>
          {TERMS.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </div>
    </>
  );
}
