"use client";

import Image from "next/image";
import { Link, useT } from "@/i18n/client";
import { useSyncExternalStore } from "react";
import type { Product } from "@/lib/catalog";
import { HeartIcon, PlusIcon, Stars } from "./icons";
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
  const t = useT();
  const handle = p.handle as string;
  const [wished, toggleWish] = useWishlist(handle);
  return (
    <article className={s.card}>
      <div className={s.media}>
        <Link href={p.href} className={s.mediaLink} tabIndex={-1} aria-hidden="true">
          {p.image && (
            <Image src={p.image} loader={loaderFor(p.image)} alt={p.title} fill sizes="(min-width:1150px) 300px, (min-width:768px) 33vw, 50vw" className={s.img} />
          )}
          {p.hoverImage && (
            <Image src={p.hoverImage} loader={loaderFor(p.hoverImage)} alt="" fill sizes="(min-width:1150px) 300px, 33vw" className={`${s.img} ${s.imgHover}`} />
          )}
        </Link>
        {p.salePercent ? <span className={s.badge}>
            <bdi dir="ltr">-{p.salePercent}%</bdi>
          </span> : null}
        <button
          type="button"
          className={`${s.wish} ${wished ? s.wished : ""}`}
          onClick={toggleWish}
          aria-pressed={wished}
          aria-label={t(wished ? "إزالة من قائمة الأمنيات" : "أضف إلى قائمة الأمنيات")}
        >
          <HeartIcon />
        </button>
      </div>
      <div className={s.info}>
        {p.vendor && <bdi className={s.vendor}>{p.vendor}</bdi>}
        <h3 className={s.titleWrap}>
          <Link href={p.href} className={s.title}>
            {p.title}
          </Link>
        </h3>
        {p.reviews > 0 && (
          <div className={s.rating} aria-label={t("{n} من 5", { n: (p.rating ?? 5).toFixed(1) })}>
            <Stars rating={p.rating ?? 5} className={s.stars} />
            <span>({p.reviews})</span>
          </div>
        )}
      </div>
      <div className={s.buy}>
        <div className={s.price}>
          <span className={s.now}>
            <span className="sr-only">{t(p.compareAt ? "سعر التخفيض" : "السعر العادي")}</span>
            {p.price}
          </span>
          {p.compareAt && (
            <s className={s.was}>
              <span className="sr-only">{t("السعر العادي")}</span>
              {p.compareAt}
            </s>
          )}
        </div>
        {p.available === false ? (
          <span className={s.soldOut}>{t("نفد")}</span>
        ) : (
          <button type="button" className={s.add} onClick={() => cart.add(handle)} aria-label={t("أضف {title} إلى عربة التسوق", { title: p.title })}>
            <PlusIcon />
          </button>
        )}
      </div>
    </article>
  );
}
