"use client";

import { useT } from "@/i18n/client";
import { useSyncExternalStore } from "react";
import { SocialIcon, WhatsAppIcon } from "./icons";
import s from "./product-page.module.css";

const never = () => () => {};

/** The address is read in the browser, so the links are right on any domain the store runs on. */
export function ShareLinks({ title }: { title: string }) {
  const t = useT();
  const url = encodeURIComponent(useSyncExternalStore(never, () => location.origin + location.pathname, () => ""));
  const text = encodeURIComponent(title);
  const links = [
    { name: t("فيسبوك"), href: `https://www.facebook.com/sharer/sharer.php?u=${url}`, icon: <SocialIcon name="facebook" /> },
    { name: "X", href: `https://x.com/intent/post?url=${url}&text=${text}`, icon: <SocialIcon name="x" /> },
    { name: t("واتساب"), href: `https://wa.me/?text=${text}%20${url}`, icon: <WhatsAppIcon /> },
  ];
  return (
    <div className={s.share}>
      <span>{t("شارك المنتج")}</span>
      {links.map((l) => (
        <a key={l.name} href={l.href} target="_blank" rel="noopener noreferrer nofollow" aria-label={t("مشاركة على {name}", { name: l.name })}>
          {l.icon}
        </a>
      ))}
    </div>
  );
}
