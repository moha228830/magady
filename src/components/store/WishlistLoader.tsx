"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useWishlistHandles } from "./ProductCard";

/**
 * The wishlist is kept in the visitor's browser. The wishlist page's address carries its handles so the server can render
 * those products; this keeps the address the same as the list, also after a heart is pressed on the page itself.
 */
export function WishlistLoader({ shown }: { shown: string[] }) {
  const router = useRouter();
  const list = useWishlistHandles();
  const want = list?.join(",");
  const have = shown.join(",");
  useEffect(() => {
    if (want === undefined || want === have) return;
    const q = new URLSearchParams(location.search);
    q.delete("page");
    if (want) q.set("items", want);
    else q.delete("items");
    router.replace(`/search?${q}`, { scroll: false });
  }, [want, have, router]);
  return null;
}
