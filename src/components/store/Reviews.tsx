import type { PublicReview } from "@/domain/reviews";
import { Stars } from "./icons";
import s from "./content-page.module.css";

const day = new Intl.DateTimeFormat("ar-AE-u-nu-latn", { dateStyle: "medium", timeZone: "Asia/Dubai" });

export function Reviews({ reviews }: { reviews: PublicReview[] }) {
  if (!reviews.length)
    return (
      <section className="sv-container" aria-label="مراجعات العملاء">
        <div className={s.noReviews}>
          <div>
            <h2>مراجعات العملاء</h2>
            <p>كن أول من يكتب مراجعة. بعد استلام طلبك، افتح رابط الطلب وقيّم المنتج.</p>
          </div>
          <Stars rating={0} className={s.stars} />
        </div>
      </section>
    );
  const average = reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;
  return (
    <section id="reviews" className={`sv-container ${s.reviews}`} aria-label="تقييمات العملاء">
      <h2>
        تقييمات العملاء <span>{average.toFixed(1)} من 5 ({reviews.length})</span>
      </h2>
      <ul>
        {reviews.map((r) => (
          <li key={r.id}>
            <Stars rating={r.rating} className={s.stars} />
            <span className="sr-only">{r.rating} من 5</span>
            <p>{r.body}</p>
            <small>
              {r.name}، اشترى المنتج من المتجر · {day.format(r.created_at)}
            </small>
          </li>
        ))}
      </ul>
    </section>
  );
}
