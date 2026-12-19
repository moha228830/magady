import { getLocale } from "@/i18n/server";
import type { PublicReview } from "@/domain/reviews";
import { Stars } from "./icons";
import { translator } from "@/i18n/translate";
import s from "./content-page.module.css";


export async function Reviews({ reviews }: { reviews: PublicReview[] }) {
  const locale = await getLocale();
  const t = translator(locale);
  const day = new Intl.DateTimeFormat(locale === "en" ? "en-AE" : "ar-AE-u-nu-latn", { dateStyle: "medium", timeZone: "Asia/Dubai" });
  if (!reviews.length)
    return (
      <section className="sv-container" aria-label={t("مراجعات العملاء")}>
        <div className={s.noReviews}>
          <div>
            <h2>{t("مراجعات العملاء")}</h2>
            <p>{t("كن أول من يكتب مراجعة. بعد استلام طلبك، افتح رابط الطلب وقيّم المنتج.")}</p>
          </div>
          <Stars rating={0} className={s.stars} />
        </div>
      </section>
    );
  const average = reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;
  return (
    <section id="reviews" className={`sv-container ${s.reviews}`} aria-label={t("تقييمات العملاء")}>
      <h2>
        {t("تقييمات العملاء")} <span>{t("{n} من 5", { n: average.toFixed(1) })} ({reviews.length})</span>
      </h2>
      <ul>
        {reviews.map((r) => (
          <li key={r.id}>
            <Stars rating={r.rating} className={s.stars} />
            <span className="sr-only">{t("{n} من 5", { n: r.rating })}</span>
            <p>{r.body}</p>
            <small>
              {t("{name}، اشترى المنتج من المتجر", { name: r.name })} · {day.format(r.created_at)}
            </small>
          </li>
        ))}
      </ul>
    </section>
  );
}
