"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import type { Translate } from "@/i18n/translate";
import { BASE } from "@/lib/base-path";

/**
 * The cart lives in localStorage (handles + quantities only). Titles, prices and stock always come
 * from the server (/api/cart), so a stale browser can never show or send an old price.
 */
export interface CartLine {
  h: string;
  q: number;
}
/** What /api/cart returns for each handle it knows. */
export interface CartItemData {
  h: string;
  title: string;
  vendor: string;
  sku: string;
  price: number | null;
  compareAt: number | null;
  available: boolean;
  /** units left to order; null = the store has not counted this product */
  left: number | null;
  image: string | null;
  href: string;
}

const KEY = "sv-cart";
const EVENT = "sv-cart-change";
const OPEN_EVENT = "sv-cart-open";
export const MAX_QTY = 99;

let cache: { raw: string | null; lines: CartLine[] } = { raw: null, lines: [] };
const EMPTY: CartLine[] = [];

function readLines(): CartLine[] {
  const raw = localStorage.getItem(KEY);
  if (raw === cache.raw) return cache.lines; // same reference → no re-render loop
  let lines: CartLine[] = [];
  try {
    const parsed: unknown = JSON.parse(raw || "[]");
    if (Array.isArray(parsed)) {
      lines = parsed
        .filter((l): l is CartLine => !!l && typeof l.h === "string" && typeof l.q === "number")
        .map((l) => ({ h: l.h, q: Math.min(MAX_QTY, Math.max(1, Math.floor(l.q))) }));
    }
  } catch {
    lines = [];
  }
  cache = { raw, lines };
  return lines;
}

function write(lines: CartLine[]) {
  localStorage.setItem(KEY, JSON.stringify(lines));
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

export function useCartLines(): CartLine[] {
  return useSyncExternalStore(subscribe, readLines, () => EMPTY);
}

export function useCartCount(): number {
  return useCartLines().reduce((n, l) => n + l.q, 0);
}

export const cart = {
  add(h: string, q = 1, open = true) {
    const lines = readLines();
    const found = lines.find((l) => l.h === h);
    write(
      found
        ? lines.map((l) => (l.h === h ? { h, q: Math.min(MAX_QTY, l.q + q) } : l))
        : [...lines, { h, q: Math.min(MAX_QTY, Math.max(1, q)) }],
    );
    if (open) window.dispatchEvent(new Event(OPEN_EVENT));
  },
  setQty(h: string, q: number) {
    write(readLines().map((l) => (l.h === h ? { h, q: Math.min(MAX_QTY, Math.max(1, Math.floor(q) || 1)) } : l)));
  },
  remove(h: string) {
    write(readLines().filter((l) => l.h !== h));
  },
  clear() {
    write([]);
  },
  open() {
    window.dispatchEvent(new Event(OPEN_EVENT));
  },
  onOpen(cb: () => void) {
    window.addEventListener(OPEN_EVENT, cb);
    return () => window.removeEventListener(OPEN_EVENT, cb);
  },
};

/* ---------------------------------------------------------------- live product data for the lines */

const dataCache = new Map<string, CartItemData | null>();
/** Delivery fee in dirhams from the last answer; null = agreed on confirmation. */
let shippingFee: number | null = null;

/** Current data for every line (null = no longer in the catalog). `loading` until the first answer. */
export function useCartItems(lines: CartLine[]) {
  const key = lines.map((l) => l.h).sort().join("\n");
  const [version, setVersion] = useState(0);
  const [round, setRound] = useState(0);
  useEffect(() => {
    const missing = key ? key.split("\n").filter((h) => !dataCache.has(h)) : [];
    if (!missing.length) return;
    let alive = true;
    const qs = missing.map((h) => `h=${encodeURIComponent(h)}`).join("&");
    fetch(`${BASE}/api/cart?${qs}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((data: { items: CartItemData[]; shippingFils: number | null }) => {
        shippingFee = data.shippingFils == null ? null : data.shippingFils / 100;
        const got = new Map(data.items.map((i) => [i.h, i]));
        missing.forEach((h) => dataCache.set(h, got.get(h) ?? null));
      })
      .catch(() => missing.forEach((h) => dataCache.delete(h)))
      .finally(() => alive && setVersion((v) => v + 1));
    return () => {
      alive = false;
    };
  }, [key, round]);

  /** Ask the server again, after it refused an order because a price or stock changed. */
  const refresh = () => {
    lines.forEach((l) => dataCache.delete(l.h));
    setRound((r) => r + 1);
  };

  const loading = lines.some((l) => !dataCache.has(l.h));
  const items = lines.map((l) => ({ line: l, data: dataCache.get(l.h) ?? null }));
  const buyable = items.filter((i) => i.data?.available && i.data.price != null);
  const subtotal = buyable.reduce((sum, i) => sum + (i.data?.price ?? 0) * i.line.q, 0);
  const savings = buyable.reduce(
    (sum, i) => sum + Math.max(0, ((i.data?.compareAt ?? 0) - (i.data?.price ?? 0)) * i.line.q),
    0,
  );
  const buyableQty = buyable.reduce((n, i) => n + i.line.q, 0);
  return { items, loading, subtotal, savings, buyableCount: buyable.length, buyableQty, version, refresh, shipping: shippingFee };
}

export const money = (n: number, t: Translate) => t("{n} د.إ.", { n: n.toFixed(2) });

export const shippingNote = (fee: number | null, t: Translate) =>
  fee == null
    ? t("الأسعار شاملة الضريبة، ورسوم الشحن تُحدَّد عند تأكيد الطلب.")
    : fee === 0
      ? t("الأسعار شاملة الضريبة، والشحن مجاني داخل الإمارات.")
      : t("الأسعار شاملة الضريبة، والشحن داخل الإمارات {fee}", { fee: money(fee, t) });
