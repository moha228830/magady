"use client";

import { useState } from "react";
import { DISCOUNT_PROBLEMS, type DiscountProblem } from "@/domain/discounts";
import { BASE } from "@/lib/base-path";
import type { CartLine } from "./cart-store";
import s from "./cart.module.css";

export interface Coupon {
  code: string;
  fils: number;
  /** The cart it was worked out for; another cart needs a new answer. */
  lines: string;
}
export const linesKey = (lines: CartLine[]) => lines.map((l) => `${l.h}:${l.q}`).join("\n");

/** Asks the server what a code is worth. The order itself is checked again on the server. */
export function CouponField({ coupon, phone, lines, disabled, onChange }: {
  coupon: Coupon | null;
  phone: string;
  lines: CartLine[];
  disabled: boolean;
  onChange: (c: Coupon | null) => void;
}) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");

  if (coupon)
    return (
      <div className={s.coupon}>
        <div>
          <p>
            كود <bdi>{coupon.code}</bdi> مطبّق.
          </p>
          <button type="button" onClick={() => onChange(null)}>
            إزالة
          </button>
        </div>
      </div>
    );

  const apply = async () => {
    if (!code.trim()) return;
    setBusy(true);
    setProblem("");
    try {
      const res = await fetch(`${BASE}/api/discount`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, phone, lines }),
      });
      const data: { code?: string; fils?: number; problem?: DiscountProblem; error?: string } = await res.json();
      if (data.code && data.fils) return onChange({ code: data.code, fils: data.fils, lines: linesKey(lines) });
      if (data.code) setProblem("منتجات سلتك عليها خصم أكبر بالفعل، فالكود لا يضيف شيئاً.");
      else if (data.error === "busy") setProblem("محاولات كثيرة. انتظر 10 دقائق ثم حاول مرة أخرى.");
      else setProblem(data.problem ? DISCOUNT_PROBLEMS[data.problem] : "تعذّر التحقق من الكود. حاول مرة أخرى.");
    } catch {
      setProblem("تعذّر التحقق من الكود. حاول مرة أخرى.");
    }
    setBusy(false);
  };

  return (
    <div className={s.coupon}>
      <div>
        <input
          value={code}
          onChange={(e) => setCode(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== "Enter") return;
            e.preventDefault(); // Enter here applies the code instead of sending the order
            void apply();
          }}
          dir="ltr"
          maxLength={30}
          autoComplete="off"
          placeholder="كود الخصم"
          aria-label="كود الخصم"
        />
        <button type="button" onClick={apply} disabled={disabled || busy || !code.trim()}>
          {busy ? "…" : "تطبيق"}
        </button>
      </div>
      {problem && (
        <p className={s.err} role="alert">
          {problem}
        </p>
      )}
    </div>
  );
}
