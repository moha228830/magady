"use client";

import { startTransition, useActionState, useState, type FormEvent, type ReactNode } from "react";
import type { OrderStatus } from "@/lib/order-status";
import {
  importAction,
  loginAction,
  paidAction,
  priceAction,
  shippingAction,
  statusAction,
  stockAction,
  type FormState,
} from "./actions";
import s from "./admin.module.css";

/** React empties a form after `action={…}`, which would lose what was typed when the server says no. */
const sendWith = (action: (form: FormData) => void) => (e: FormEvent<HTMLFormElement>) => {
  e.preventDefault();
  const form = new FormData(e.currentTarget);
  startTransition(() => action(form));
};

function Result({ state }: { state: FormState }) {
  if (state.error) return <p className={s.error} role="alert">{state.error}</p>;
  if (state.ok) return <p className={s.ok} role="status">{state.ok}</p>;
  return null;
}

export function LoginForm() {
  const [state, action, busy] = useActionState(loginAction, {});
  return (
    <form onSubmit={sendWith(action)} className={s.stack}>
      <label className={s.field}>
        البريد الإلكتروني
        <input name="email" type="email" dir="ltr" autoComplete="username" required />
      </label>
      <label className={s.field}>
        كلمة المرور
        <input name="password" type="password" dir="ltr" autoComplete="current-password" required />
      </label>
      <Result state={state} />
      <button className={s.primary} disabled={busy}>
        {busy ? "جارٍ الدخول…" : "دخول"}
      </button>
    </form>
  );
}

/** One step of an order: hidden order data, the step's own fields, and its button. */
function StepForm({ number, from, to, label, danger, children }: {
  number: string;
  from: OrderStatus;
  to: OrderStatus;
  label: string;
  danger?: boolean;
  children?: ReactNode;
}) {
  const [state, action, busy] = useActionState(statusAction, {});
  return (
    <form onSubmit={sendWith(action)} className={s.stack}>
      <input type="hidden" name="number" value={number} />
      <input type="hidden" name="from" value={from} />
      <input type="hidden" name="to" value={to} />
      {children}
      <Result state={state} />
      <button className={danger ? s.danger : s.primary} disabled={busy}>
        {busy ? "جارٍ الحفظ…" : label}
      </button>
    </form>
  );
}

export function OrderSteps({ number, status, shipping }: { number: string; status: OrderStatus; shipping: string }) {
  const step = { number, from: status };
  const cancel = (
    <details className={s.more}>
      <summary>إلغاء الطلب</summary>
      <StepForm {...step} to="cancelled" label="تأكيد الإلغاء" danger>
        <label className={s.field}>
          سبب الإلغاء (اختياري)
          <input name="note" maxLength={300} />
        </label>
        <p className={s.hint}>الكميات المحجوزة هترجع متاحة للبيع. الإلغاء نهائي.</p>
      </StepForm>
    </details>
  );
  if (status === "pending")
    return (
      <>
        <StepForm {...step} to="confirmed" label="تأكيد الطلب">
          <label className={s.field}>
            رسوم الشحن (درهم)
            <input name="shipping" inputMode="decimal" dir="ltr" defaultValue={shipping} placeholder="25" />
          </label>
          <p className={s.hint}>كلّم العميل واتفق معه على الإجمالي قبل التأكيد.</p>
        </StepForm>
        {cancel}
      </>
    );
  if (status === "confirmed")
    return (
      <>
        <StepForm {...step} to="shipped" label="خرج للتوصيل">
          <p className={s.hint}>الكميات هتتخصم من المخزون.</p>
        </StepForm>
        {cancel}
      </>
    );
  if (status === "shipped")
    return (
      <>
        <StepForm {...step} to="delivered" label="تم التوصيل" />
        <details className={s.more}>
          <summary>العميل رفض الاستلام</summary>
          <StepForm {...step} to="returned" label="تسجيل الرجوع" danger>
            <label className={s.check}>
              <input type="checkbox" name="restock" />
              المنتجات سليمة، رجّعها للمخزون
            </label>
            <label className={s.field}>
              ملاحظة (اختياري)
              <input name="note" maxLength={300} />
            </label>
          </StepForm>
        </details>
      </>
    );
  return null;
}

export function PaidForm({ number, total }: { number: string; total: string }) {
  const [state, action, busy] = useActionState(paidAction, {});
  return (
    <form onSubmit={sendWith(action)} className={s.stack}>
      <input type="hidden" name="number" value={number} />
      <p className={s.hint}>اضغط لما يوصلك {total} من شركة الشحن.</p>
      <Result state={state} />
      <button className={s.primary} disabled={busy}>
        {busy ? "جارٍ الحفظ…" : "استلمت المبلغ"}
      </button>
    </form>
  );
}

export function StockForm({ handle, title, stock }: { handle: string; title: string; stock: number | null }) {
  const [state, action, busy] = useActionState(stockAction, {});
  const saved = stock == null ? "" : String(stock);
  const [value, setValue] = useState(saved);
  return (
    <form onSubmit={sendWith(action)} className={s.stockForm}>
      <input type="hidden" name="handle" value={handle} />
      <input
        name="stock"
        inputMode="numeric"
        dir="ltr"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="—"
        aria-label={`الكمية على الرف: ${title}`}
      />
      <button className={s.small} disabled={busy || value.trim() === saved}>
        حفظ
      </button>
      <Result state={value.trim() === saved || state.error ? state : {}} />
    </form>
  );
}

export function PriceForm({ handle, title, price, compare }: { handle: string; title: string; price: string; compare: string }) {
  const [state, action, busy] = useActionState(priceAction, {});
  const [now, setNow] = useState(price);
  const [was, setWas] = useState(compare);
  const same = now.trim() === price && was.trim() === compare;
  return (
    <form onSubmit={sendWith(action)} className={s.stockForm}>
      <input type="hidden" name="handle" value={handle} />
      <input name="price" inputMode="decimal" dir="ltr" value={now} onChange={(e) => setNow(e.target.value)} aria-label={`السعر: ${title}`} />
      <input
        name="compare"
        inputMode="decimal"
        dir="ltr"
        value={was}
        onChange={(e) => setWas(e.target.value)}
        placeholder="قبل الخصم"
        aria-label={`السعر قبل الخصم: ${title}`}
      />
      <button className={s.small} disabled={busy || same}>
        حفظ
      </button>
      <Result state={same || state.error ? state : {}} />
    </form>
  );
}

const WHY = {
  quantity: "الكمية ليست رقماً صحيحاً",
  unknown: "المنتج غير موجود",
  reserved: "الكمية أقل من المحجوز لطلبات مفتوحة",
  repeated: "المنتج مكرر في الملف",
};
export function ImportForm() {
  const [state, action, busy] = useActionState(importAction, {});
  return (
    <form onSubmit={sendWith(action)} className={s.stack}>
      <input type="file" name="file" accept=".csv,text/csv" aria-label="ملف الكميات" required />
      <button className={s.primary} disabled={busy}>
        {busy ? "جارٍ الرفع…" : "رفع الكميات"}
      </button>
      {state.error && <p className={s.error} role="alert">{state.error}</p>}
      {state.report && (
        <div role="status">
          <p className={s.ok}>
            تم تحديث {state.report.updated} منتج. {state.report.blank} صف من غير كمية اتساب زي ما هو.
          </p>
          {state.report.problems.length > 0 && (
            <>
              <p className={s.error}>صفوف ما اتحفظتش:</p>
              <ul className={s.problems}>
                {state.report.problems.map((p) => (
                  <li key={p.line}>
                    سطر {p.line}: <bdi>{p.product || "—"}</bdi>، {WHY[p.why]}
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}
    </form>
  );
}

export function ShippingForm({ shipping }: { shipping: string | null }) {
  const [state, action, busy] = useActionState(shippingAction, {});
  const [fixed, setFixed] = useState(shipping != null);
  const [amount, setAmount] = useState(shipping ?? "");
  return (
    <form onSubmit={sendWith(action)} className={s.stack}>
      <label className={s.check}>
        <input type="radio" name="mode" value="later" checked={!fixed} onChange={() => setFixed(false)} />
        تتحدد مع العميل عند تأكيد كل طلب
      </label>
      <label className={s.check}>
        <input type="radio" name="mode" value="fixed" checked={fixed} onChange={() => setFixed(true)} />
        مبلغ ثابت لكل الإمارات
      </label>
      {fixed && (
        <label className={s.field}>
          رسوم الشحن (درهم)
          <input name="shipping" inputMode="decimal" dir="ltr" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="25" />
        </label>
      )}
      <Result state={state} />
      <button className={s.primary} disabled={busy}>
        {busy ? "جارٍ الحفظ…" : "حفظ"}
      </button>
    </form>
  );
}
