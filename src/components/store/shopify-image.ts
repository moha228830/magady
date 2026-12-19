"use client";

import type { ImageLoaderProps } from "next/image";

/** Shopify's CDN resizes on its own (`width=`), so catalog images skip the Next.js optimizer. */
export function shopifyLoader({ src, width }: ImageLoaderProps): string {
  const url = new URL(src);
  url.searchParams.set("width", String(width));
  return url.toString();
}

export function isShopifyImage(src: string | null | undefined): src is string {
  return Boolean(src && src.startsWith("https://cdn.shopify.com/"));
}

/** Pass as `loader` to next/image: Shopify's loader for CDN images, the default for local files. */
export function loaderFor(src: string | null | undefined) {
  return isShopifyImage(src) ? shopifyLoader : undefined;
}
