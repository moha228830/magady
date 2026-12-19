"use client";

import { useT } from "@/i18n/client";
import { startTransition, useActionState, useState } from "react";
import { reviewAction } from "./actions";
import { StarIcon } from "@/components/store/icons";
import s from "@/components/store/content-page.module.css";

export function ReviewForm({ token, handle, title }: { token: string; handle: string; title: string }) {
  const t = useT();
  const [error, action, busy] = useActionState(reviewAction, "");
  const [rating, setRating] = useState(0);
  return (
    <form
      className={s.reviewForm}
      onSubmit={(e) => {
        e.preventDefault();
        const form = new FormData(e.currentTarget);
        startTransition(() => action(form));
      }}
    >
      <input type="hidden" name="token" value={token} />
      <input type="hidden" name="handle" value={handle} />
      <fieldset>
        <legend>{title}</legend>
        <div className={s.pick}>
          {[1, 2, 3, 4, 5].map((n) => (
            <label key={n} className={n <= rating ? s.on : undefined}>
              <input type="radio" name="rating" value={n} checked={rating === n} onChange={() => setRating(n)} aria-label={t("{n} من 5", { n })} />
              <StarIcon />
            </label>
          ))}
        </div>
      </fieldset>
      <textarea name="body" rows={3} maxLength={1000} placeholder={t("رأيك في المنتج (اختياري)")} aria-label={t("رأيك في {title}", { title })} />
      {error && <p role="alert">{t(error)}</p>}
      <button disabled={busy}>{t(busy ? "جارٍ الإرسال…" : "إرسال التقييم")}</button>
    </form>
  );
}
