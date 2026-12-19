"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { cart } from "./cart-store";
import { CartIcon, HeartIcon, WhatsAppIcon } from "./icons";
import { useWishlist } from "./ProductCard";
import s from "./product-page.module.css";

const WA_NUMBER = "971502907064";

/** Quantity, add to cart, buy now, and a direct WhatsApp order as a fallback. */
export function OrderBox({
  handle,
  title,
  sku,
  available,
}: {
  handle: string;
  title: string;
  sku: string;
  available: boolean;
}) {
  const router = useRouter();
  const [qty, setQty] = useState(1);
  const [wished, toggleWish] = useWishlist(handle);
  const text = [`مرحباً شوبيفيت، أريد طلب:`, `${title}`, sku ? `SKU: ${sku}` : "", `الكمية: ${qty}`]
    .filter(Boolean)
    .join("\n");
  const href = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(text)}`;
  return (
    <div className={s.order}>
      <div className={s.qty}>
        <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label={`تقليل الكمية لـ ${title}`}>
          −
        </button>
        <input
          type="number"
          min={1}
          value={qty}
          onChange={(e) => setQty(Math.max(1, parseInt(e.target.value, 10) || 1))}
          aria-label="الكمية"
        />
        <button type="button" onClick={() => setQty((q) => q + 1)} aria-label={`زيادة الكمية لـ ${title}`}>
          +
        </button>
      </div>
      {available ? (
        <button type="button" className={s.orderBtn} onClick={() => cart.add(handle, qty)}>
          <CartIcon />
          أضف إلى السلة
        </button>
      ) : (
        <span className={`${s.orderBtn} ${s.soldOut}`} aria-disabled="true">
          غير متوفر حالياً
        </span>
      )}
      <button
        type="button"
        className={`${s.wish} ${wished ? s.wished : ""}`}
        onClick={toggleWish}
        aria-pressed={wished}
        aria-label={wished ? "إزالة من قائمة الأمنيات" : "أضف إلى قائمة الأمنيات"}
      >
        <HeartIcon />
      </button>
      {available && (
        <div className={s.buyRow}>
          <button
            type="button"
            className={s.buyNow}
            onClick={() => {
              cart.add(handle, qty, false);
              router.push("/checkout");
            }}
          >
            اشترِ الآن
          </button>
          <a className={s.waLink} href={href} target="_blank" rel="noopener">
            <WhatsAppIcon />
            أو اطلب عبر واتساب
          </a>
        </div>
      )}
    </div>
  );
}
