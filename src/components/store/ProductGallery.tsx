"use client";

import Image from "next/image";
import { useState } from "react";
import { loaderFor } from "./shopify-image";
import s from "./product-page.module.css";

/** Main image + thumbnails (vertical rail on desktop, row under the image on phones). */
export function ProductGallery({ images, title }: { images: { src: string }[]; title: string }) {
  const [active, setActive] = useState(0);
  if (!images.length) {
    return <div className={`${s.main} ${s.noImage}`} aria-label="لا توجد صورة" />;
  }
  const img = images[Math.min(active, images.length - 1)];
  return (
    <div className={s.gallery}>
      <div className={s.main}>
        <Image
          src={img.src}
          loader={loaderFor(img.src)}
          alt={title}
          fill
          priority
          sizes="(min-width:1150px) 600px, (min-width:768px) 50vw, 100vw"
          className={s.mainImg}
        />
      </div>
      {images.length > 1 && (
        <div className={s.thumbs} role="tablist" aria-label="صور المنتج">
          {images.map((im, i) => (
            <button
              key={im.src}
              type="button"
              role="tab"
              aria-selected={i === active}
              aria-label={`الصورة ${i + 1}`}
              className={`${s.thumb} ${i === active ? s.thumbOn : ""}`}
              onClick={() => setActive(i)}
            >
              <Image src={im.src} loader={loaderFor(im.src)} alt="" fill sizes="80px" className={s.thumbImg} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
