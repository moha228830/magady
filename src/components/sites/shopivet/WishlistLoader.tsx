"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/**
 * The wishlist is kept in the visitor's browser; on first visit to the wishlist page, put the saved
 * handles in the URL so the server can render those products.
 */
export function WishlistLoader({ hasItems }: { hasItems: boolean }) {
  const router = useRouter();
  useEffect(() => {
    if (hasItems) return;
    let list: string[] = [];
    try {
      list = JSON.parse(localStorage.getItem("sv-wishlist") || "[]");
    } catch {
      /* empty or corrupt list */
    }
    if (list.length) {
      router.replace(`/search?view=wishlist&items=${list.map(encodeURIComponent).join(",")}`);
    }
  }, [hasItems, router]);
  return null;
}
