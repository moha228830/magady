"use client";

import Image from "next/image";
import Link from "next/link";
import { useSyncExternalStore } from "react";
import type { Product } from "@/lib/catalog";
import { CartIcon, EyeIcon, HeartIcon, Stars } from "./icons";
import s from "./product-card.module.css";
import { cart } from "./cart-store";
import { loaderFor } from "./shopify-image";

const WISHLIST_KEY = "sv-wishlist";

const WISHLIST_EVENT = "sv-wishlist-change";
const readList = (): string[] => {
  try {
    return JSON.parse(localStorage.getItem(WISHLIST_KEY) || "[]");
  } catch {
    return [];
  }
};
const subscribe = (cb: () => void) => {
  window.addEventListener(WISHLIST_EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(WISHLIST_EVENT, cb);
    window.removeEventListener("storage", cb);
  };
};

/** Wishlist kept in localStorage until the store has customer accounts. */
export function useWishlist(handle: string) {
  const on = useSyncExternalStore(subscribe, () => readList().includes(handle), () => false);
  const toggle = () => {
    const list = readList();
    const next = list.includes(handle) ? list.filter((h) => h !== handle) : [...list, handle];
    localStorage.setItem(WISHLIST_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(WISHLIST_EVENT));
  };
  return [on, toggle] as const;
}

/** The handles on the wishlist, or undefined until the page runs in the browser. */
export function useWishlistHandles(): string[] | undefined {
  const raw = useSyncExternalStore(subscribe, () => readList().join("\n"), () => undefined);
  return raw?.split("\n").filter(Boolean);
}

/** How many products are on the wishlist (header badge). */
export function useWishlistCount() {
  return useSyncExternalStore(subscribe, () => readList().length, () => 0);
}

export function ProductCard({ product: p }: { product: Product }) {
  const [wished, toggleWish] = useWishlist(p.handle ?? p.href);
  return (
    <article className={s.card}>
      <div className={s.media}>
        <Link href={p.href} className={s.mediaLink} tabIndex={-1} aria-hidden="true">
          {p.image && (
            <Image src={p.image} loader={loaderFor(p.image)} alt={p.title} fill sizes="(min-width:1150px) 260px, (min-width:768px) 33vw, 50vw" className={s.img} />
          )}
          {p.hoverImage && (
            <Image src={p.hoverImage} loader={loaderFor(p.hoverImage)} alt="" fill sizes="(min-width:1150px) 260px, 33vw" className={`${s.img} ${s.imgHover}`} />
          )}
        </Link>
        {p.salePercent ? <span className={s.badge}>-{p.salePercent}%</span> : null}
        <div className={s.sideBtns}>
          <button
            type="button"
            className={`${s.roundBtn} ${s.wish} ${wished ? s.wished : ""}`}
            onClick={toggleWish}
            aria-pressed={wished}
            aria-label={wished ? "إزالة من قائمة الأمنيات" : "أضف إلى قائمة الأمنيات"}
          >
            <HeartIcon />
          </button>
          <Link href={p.href} className={`${s.roundBtn} ${s.quick}`} aria-label="عرض سريع">
            <EyeIcon />
          </Link>
        </div>
        {!p.handle ? (
          <Link href={p.href} className={s.cartBtn} aria-label="أضف إلى عربة التسوق">
            <CartIcon />
            <span>أضف إلى عربة التسوق</span>
          </Link>
        ) : p.available === false ? (
          <Link href={p.href} className={`${s.cartBtn} ${s.soldOut}`} aria-label={`نفد من المخزون: ${p.title}`}>
            <CartIcon />
            <span>نفد من المخزون</span>
          </Link>
        ) : (
          <button
            type="button"
            className={s.cartBtn}
            onClick={() => cart.add(p.handle as string)}
            aria-label={`أضف ${p.title} إلى عربة التسوق`}
          >
            <CartIcon />
            <span>أضف إلى عربة التسوق</span>
          </button>
        )}
      </div>
      <div className={s.info}>
        <h3 className={s.titleWrap}>
          <Link href={p.href} className={s.title}>
            {p.title}
          </Link>
        </h3>
        {p.reviews > 0 && (
          <div className={s.rating} aria-label={`${(p.rating ?? 5).toFixed(1)} من 5`}>
            <Stars rating={p.rating ?? 5} className={s.stars} />
            <span>
              {p.reviews} {p.reviews === 1 ? "مراجعة" : "مراجعات"}
            </span>
          </div>
        )}
        <div className={s.price}>
          <span className={s.now}>
            <span className="sr-only">{p.compareAt ? "سعر التخفيض" : "السعر العادي"}</span>
            {p.price}
          </span>
          {p.compareAt && (
            <s className={s.was}>
              <span className="sr-only">السعر العادي</span>
              {p.compareAt}
            </s>
          )}
        </div>
      </div>
    </article>
  );
}
