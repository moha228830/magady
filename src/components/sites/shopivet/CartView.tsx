"use client";

import Link from "next/link";
import { cart, money, shippingNote, useCartItems, useCartLines } from "./cart-store";
import { CartLines, EmptyCart } from "./CartLines";
import s from "./cart.module.css";

/** Full cart page (/cart). */
export function CartView() {
  const lines = useCartLines();
  const { items, loading, subtotal, savings, buyableCount, buyableQty, shipping } = useCartItems(lines);

  if (!lines.length) return <EmptyCart />;
  return (
    <div className={s.page}>
      <section className={s.pageLines} aria-label="المنتجات في السلة">
        <div className={s.pageLinesHead}>
          <span>المنتج</span>
          <span>الإجمالي</span>
        </div>
        <CartLines items={items} loading={loading} />
        <div className={s.pageLinesFoot}>
          <Link href="/collections/all" className={s.textLink}>
            متابعة التسوق
          </Link>
          <button type="button" className={s.textLink} onClick={() => cart.clear()}>
            إفراغ السلة
          </button>
        </div>
      </section>
      <aside className={s.summary} aria-label="ملخص الطلب">
        <h2>ملخص الطلب</h2>
        <div className={s.totalRow}>
          <span>عدد المنتجات</span>
          <span>{loading ? "…" : buyableQty}</span>
        </div>
        {savings > 0 && (
          <div className={`${s.totalRow} ${s.saving}`}>
            <span>وفّرت</span>
            <span>{money(savings)}</span>
          </div>
        )}
        <div className={`${s.totalRow} ${s.grand}`}>
          <span>المجموع الفرعي</span>
          <strong>{loading ? "…" : money(subtotal)}</strong>
        </div>
        <p className={s.note}>{shippingNote(shipping)}</p>
        <Link
          href="/checkout"
          className={`${s.primary} ${buyableCount ? "" : s.disabled}`}
          aria-disabled={!buyableCount}
          onClick={(e) => !buyableCount && e.preventDefault()}
        >
          إتمام الطلب
        </Link>
      </aside>
    </div>
  );
}
