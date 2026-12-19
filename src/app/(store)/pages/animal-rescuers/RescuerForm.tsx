"use client";

import { startTransition, useActionState, type ReactNode } from "react";
import cart from "@/components/sites/shopivet/cart.module.css";
import s from "@/components/sites/shopivet/content-page.module.css";
import { EMIRATES } from "@/domain/order-input";
import { EXPERIENCE, ROLES, type ApplicationField } from "@/domain/rescuers";
import { applyAction } from "./actions";

/** Application to the rescuers' discount programme. The server checks every field again. */
export function RescuerForm() {
  const [state, action, busy] = useActionState(applyAction, {});
  if (state.done)
    return (
      <p role="status">
        <strong>استلمنا طلبك، شكراً لك.</strong> سنراجعه ونتواصل معك على رقم الجوال الذي كتبته.
      </p>
    );

  const field = (name: ApplicationField, label: string, input: (aria: object) => ReactNode, full = false) => {
    const error = state.fields?.[name];
    return (
      <div className={`${cart.field} ${error ? cart.fieldErr : ""} ${full ? s.full : ""}`}>
        <label htmlFor={`rs-${name}`}>{label}</label>
        {input({ id: `rs-${name}`, name, "aria-invalid": !!error, "aria-describedby": error ? `rs-${name}-err` : undefined })}
        {error && (
          <span className={cart.err} id={`rs-${name}-err`}>
            {error}
          </span>
        )}
      </div>
    );
  };
  const choice = (options: string[]) =>
    function Choice(aria: object) {
      return (
        <select {...aria} defaultValue="">
          <option value="">اختر</option>
          {options.map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
      );
    };

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        const form = new FormData(e.currentTarget);
        startTransition(() => action(form));
      }}
    >
      <div className={s.applyGrid}>
        {field("name", "الاسم الكامل *", (a) => <input {...a} autoComplete="name" />)}
        {field("phone", "رقم الجوال (واتساب) *", (a) => <input {...a} type="tel" dir="ltr" autoComplete="tel" placeholder="05x xxx xxxx" />)}
        {field("emirate", "الإمارة *", choice(EMIRATES))}
        {field("role", "صفتك *", choice(ROLES))}
        {field("org", "اسم الملجأ أو المجموعة (إن وجد)", (a) => <input {...a} />)}
        {field("licence", "رقم الترخيص (إن وجد)", (a) => <input {...a} dir="ltr" />)}
        {field("experience", "مدة الخبرة في الإنقاذ *", choice(EXPERIENCE))}
        {field("animals", "عدد الحيوانات في رعايتك الآن *", (a) => <input {...a} inputMode="numeric" dir="ltr" />)}
        {field("kinds", "أنواع الحيوانات *", (a) => <input {...a} placeholder="قطط، كلاب…" />, true)}
        {field("proof", "روابط توضح عملك في الإنقاذ *", (a) => <textarea {...a} rows={3} placeholder="حساب إنستغرام، صور، أو صفحة المجموعة" />, true)}
        {field("clinic", "العيادة البيطرية التي تتعامل معها *", (a) => <input {...a} />)}
        {field("vet", "اسم الطبيب ووسيلة التواصل معه *", (a) => <input {...a} />)}
        {field("about", "صف عملك في الإنقاذ باختصار *", (a) => <textarea {...a} rows={4} />, true)}
      </div>
      <label className={s.trap} aria-hidden="true">
        اتركه فارغاً
        <input name="website" tabIndex={-1} autoComplete="off" />
      </label>
      <label className={s.agree}>
        <input type="checkbox" name="agree" />
        أقر بأن البيانات صحيحة، وأوافق على أن يتحقق المتجر منها وأن يوقف الخصم إذا أُسيء استخدامه.
      </label>
      {state.error && (
        <p className={cart.problem} role="alert">
          {state.error}
        </p>
      )}
      <button className={cart.primary} disabled={busy}>
        {busy ? "جارٍ الإرسال…" : "إرسال الطلب"}
      </button>
    </form>
  );
}
