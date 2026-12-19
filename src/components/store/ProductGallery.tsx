"use client";

import { useT } from "@/i18n/client";
import Image from "next/image";
import { useRef, useState } from "react";
import { loaderFor } from "./shopify-image";
import s from "./product-page.module.css";

/** The pictures on one stage that hangs from the header: swipe on a phone, small pictures to choose from everywhere. */
export function ProductGallery({ images, title }: { images: { src: string }[]; title: string }) {
  const t = useT();
  const track = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const show = (i: number) => {
    const to = track.current?.children[i] as HTMLElement | undefined;
    if (to) track.current?.scrollTo({ left: to.offsetLeft }); // negative in a right-to-left page, like scrollLeft
  };
  const onScroll = () => {
    const el = track.current;
    if (el?.clientWidth) setActive(Math.round(Math.abs(el.scrollLeft) / el.clientWidth));
  };
  return (
    <div className={s.gallery}>
      <div className={s.stage}>
        {images.length ? (
          <div className={s.track} ref={track} onScroll={onScroll}>
            {images.map((im, i) => (
              <div key={im.src} className={s.slide}>
                <Image
                  src={im.src}
                  loader={loaderFor(im.src)}
                  alt={i ? t("{title}، صورة {n}", { title, n: i + 1 }) : title}
                  fill
                  priority={i === 0}
                  sizes="(min-width:1150px) 640px, (min-width:768px) 50vw, 100vw"
                  className={s.mainImg}
                />
              </div>
            ))}
          </div>
        ) : (
          <p className={s.noImage}>{t("لا توجد صورة لهذا المنتج")}</p>
        )}
        {images.length > 1 && (
          <div className={s.thumbs} role="tablist" aria-label={t("صور المنتج")}>
            {images.map((im, i) => (
              <button
                key={im.src}
                type="button"
                role="tab"
                aria-selected={i === active}
                aria-label={t("الصورة {n}", { n: i + 1 })}
                className={s.thumb}
                onClick={() => show(i)}
              >
                <Image src={im.src} loader={loaderFor(im.src)} alt="" fill sizes="64px" className={s.thumbImg} />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
