"use client";

import { BASE } from "@/lib/base-path";
import { Link, useRouter, useT } from "@/i18n/client";
import { useRef, useState, type FormEvent } from "react";
import { EMIRATES, validateDelivery, type Delivery, type DeliveryErrors } from "@/domain/order-input";
import { DISCOUNT_PROBLEMS, type DiscountProblem } from "@/domain/discounts";
import type { Translate } from "@/i18n/translate";
import { cart, money, shippingNote, useCartItems, useCartLines } from "./cart-store";
import { EmptyCart } from "./CartLines";
import { CouponField, linesKey, type Coupon } from "./CouponField";
import { OrderLines } from "./OrderLines";
import s from "./cart.module.css";

type Errors = DeliveryErrors;

/** randomUUID only exists on https and localhost; getRandomValues works everywhere. */
function newKey(): string {
  const b = crypto.getRandomValues(new Uint8Array(16));
  const x = Array.from(b, (n) => n.toString(16).padStart(2, "0")).join("");
  return [x.slice(0, 8), x.slice(8, 12), x.slice(12, 16), x.slice(16, 20), x.slice(20)].join("-");
}

const EMPTY: Delivery = { name: "", phone: "", emirate: "", address: "", notes: "" };

type Refusal = { error?: string; discount?: DiscountProblem; fields?: Errors; products?: { title: string; left: number }[] };
function explain(r: Refusal, t: Translate): string {
  if (r.error === "unavailable")
    return (r.products ?? [])
      .map((p) => (p.left > 0 ? t("المتاح من «{title}» هو {n} فقط.", { title: p.title, n: p.left }) : t("«{title}» لم يعد متوفراً.", { title: p.title })))
      .concat(t("عدّل السلة ثم أعد الإرسال."))
      .join(" ");
  if (r.discount) return t(DISCOUNT_PROBLEMS[r.discount]);
  if (r.error === "price_changed") return t("تغيّر سعر منتج أو رسوم الشحن. راجع المجموع الجديد ثم أعد الإرسال.");
  if (r.error === "busy") return t("طلبات كثيرة من شبكتك. انتظر قليلاً ثم حاول مرة أخرى، أو اطلب عبر واتساب.");
  if (r.error === "too_many") return t("لديك عدة طلبات بانتظار التأكيد. انتظر تواصل المتجر معك قبل إرسال طلب جديد.");
  return t("تعذّر تسجيل الطلب. سلتك محفوظة، حاول مرة أخرى.");
}

/** Cash-on-delivery checkout. The server sets prices and reserves stock (POST /api/orders). */
export function Checkout() {
  const t = useT();
  const router = useRouter();
  const lines = useCartLines();
  const { items, loading, subtotal, shipping, refresh } = useCartItems(lines);
  const [f, setF] = useState<Delivery>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [problem, setProblem] = useState<string | null>(null);
  const [stage, setStage] = useState<"form" | "sending" | "placed">("form");
  const [coupon, setCoupon] = useState<Coupon | null>(null);
  // one key per checkout: pressing twice or retrying after a lost reply cannot order twice
  const requestKey = useRef<string | null>(null);

  const buyable = items.filter((i) => i.data?.available && i.data.price != null);
  const skipped = items.length - buyable.length;
  const off = coupon && coupon.lines === linesKey(buyable.map((i) => i.line)) ? coupon.fils / 100 : 0;
  const set = (k: keyof Delivery) => (e: { target: { value: string } }) =>
    setF((v) => ({ ...v, [k]: e.target.value }));

  if (stage === "placed") return <p className={s.done}>{t("تم تسجيل طلبك، جارٍ فتح صفحة الطلب…")}</p>;
  if (!lines.length) return <EmptyCart />;

  const showErrors = (errs: Errors) => {
    setErrors(errs);
    const first = Object.keys(errs)[0];
    if (first) document.getElementById(`co-${first}`)?.focus();
    return !!first;
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (stage !== "form" || loading || showErrors(validateDelivery(f)) || !buyable.length) return;
    setStage("sending");
    setProblem(null);
    requestKey.current ??= newKey();
    try {
      const res = await fetch(`${BASE}/api/orders`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          key: requestKey.current,
          lines: buyable.map((i) => i.line),
          expectedFils: Math.round(subtotal * 100),
          expectedShippingFils: shipping == null ? null : Math.round(shipping * 100),
          code: off ? coupon!.code : null,
          expectedDiscountFils: Math.round(off * 100),
          delivery: f,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setStage("placed");
        buyable.forEach((i) => cart.remove(i.line.h));
        router.replace(`/orders/${data.token}`);
        return;
      }
      if (data.fields) showErrors(data.fields);
      else setProblem(explain(data, t));
      if (res.status === 409) {
        setCoupon(null); // it was worked out for the old prices
        refresh();
      }
    } catch {
      setProblem(explain({}, t));
    }
    setStage("form");
  };

  const field = (k: keyof Delivery, label: string, input: React.ReactNode) => (
    <div className={`${s.field} ${errors[k] ? s.fieldErr : ""}`}>
      <label htmlFor={`co-${k}`}>{label}</label>
      {input}
      {errors[k] && (
        <span className={s.err} id={`co-${k}-err`}>
          {t(errors[k])}
        </span>
      )}
    </div>
  );
  const aria = (k: keyof Delivery) => ({
    id: `co-${k}`,
    "aria-invalid": !!errors[k],
    "aria-describedby": errors[k] ? `co-${k}-err` : undefined,
  });

  return (
    <form className={s.page} onSubmit={submit} noValidate>
      <section className={s.form} aria-label={t("بيانات التوصيل")}>
        <h2>{t("بيانات التوصيل")}</h2>
        {field("name", t("الاسم الكامل *"), <input {...aria("name")} autoComplete="name" value={f.name} onChange={set("name")} />)}
        {field(
          "phone",
          t("رقم الجوال *"),
          <input
            {...aria("phone")}
            type="tel"
            dir="ltr"
            inputMode="tel"
            autoComplete="tel"
            placeholder="05x xxx xxxx"
            value={f.phone}
            onChange={set("phone")}
          />,
        )}
        {field(
          "emirate",
          t("الإمارة *"),
          <select {...aria("emirate")} autoComplete="address-level1" value={f.emirate} onChange={set("emirate")}>
            <option value="">{t("اختر الإمارة")}</option>
            {EMIRATES.map((c) => (
              <option key={c} value={c}>
                {t(c)}
              </option>
            ))}
          </select>,
        )}
        {field(
          "address",
          t("العنوان بالتفصيل *"),
          <input
            {...aria("address")}
            autoComplete="street-address"
            placeholder={t("المنطقة، الشارع، رقم المبنى أو الفيلا")}
            value={f.address}
            onChange={set("address")}
          />,
        )}
        {field("notes", t("ملاحظات (اختياري)"), <textarea {...aria("notes")} rows={3} value={f.notes} onChange={set("notes")} />)}

        <h2>{t("طريقة الدفع")}</h2>
        <label className={s.payOption}>
          <input type="radio" name="pay" defaultChecked />
          <span>
            <strong>{t("الدفع عند الاستلام")}</strong>
            <small>{t("التوصيل داخل الإمارات. سيتواصل معك المتجر لتأكيد الطلب.")}</small>
          </span>
        </label>
      </section>

      <aside className={s.summary} aria-label={t("ملخص الطلب")}>
        <h2>{t("طلبك")}</h2>
        <OrderLines
          lines={buyable.map(({ line, data }) => ({
            id: line.h,
            title: data!.title,
            image: data!.image,
            qty: line.q,
            total: money(data!.price! * line.q, t),
          }))}
        />
        {skipped > 0 && !loading && (
          <p className={s.lineWarn}>
            {t("{n} منتج غير متوفر في سلتك ولن يدخل في الطلب.", { n: skipped })} <Link href="/cart">{t("راجع السلة")}</Link>
          </p>
        )}
        <CouponField
          key={coupon?.code ?? "none"}
          coupon={off ? coupon : null}
          phone={f.phone}
          lines={buyable.map((i) => i.line)}
          disabled={loading || stage === "sending" || !buyable.length}
          onChange={setCoupon}
        />
        {off > 0 && (
          <>
            <div className={s.totalRow}>
              <span>{t("المجموع الفرعي")}</span>
              <span>{money(subtotal, t)}</span>
            </div>
            <div className={`${s.totalRow} ${s.saving}`}>
              <span>{t("الخصم")}</span>
              <span>−{money(off, t)}</span>
            </div>
          </>
        )}
        <div className={`${s.totalRow} ${s.grand}`}>
          <span>{t(shipping != null ? "الإجمالي مع الشحن" : off ? "الإجمالي بدون الشحن" : "المجموع الفرعي")}</span>
          <strong>{loading ? "…" : money(subtotal - off + (shipping ?? 0), t)}</strong>
        </div>
        <p className={s.note}>{shippingNote(shipping, t)}</p>
        {problem && (
          <p className={s.problem} role="alert">
            {problem}
          </p>
        )}
        <button type="submit" className={s.primary} disabled={loading || stage === "sending" || !buyable.length}>
          {t(stage === "sending" ? "جارٍ تسجيل الطلب…" : "تأكيد الطلب")}
        </button>
      </aside>
    </form>
  );
}
