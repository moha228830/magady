"use client";

import Image from "next/image";
import { loaderFor } from "./shopify-image";

/** A small square catalog picture, resized by the picture host. Usable from server components, which cannot pass a loader. */
export const CatalogImage = ({ src, size, alt = "" }: { src: string; size: number; alt?: string }) => (
  <Image src={src} loader={loaderFor(src)} alt={alt} width={size} height={size} />
);
