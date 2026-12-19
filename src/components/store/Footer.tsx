import { getLocale } from "@/i18n/server";
import Image from "next/image";
import { Link } from "@/i18n/client";
import { STORE_NAME, STORE_TAGLINE } from "@/domain/brand";
import { LINKS, SOCIAL_KEYS, type Contacts } from "@/domain/contacts";
import { Logo } from "../Logo";
import { translator } from "@/i18n/translate";
import { contentFor } from "./content";
import { SocialIcon } from "./icons";
import s from "./footer.module.css";

const APPS = [
  { key: "googlePlay", image: "/store/footer/google-play-badge.png" },
  { key: "appStore", image: "/store/footer/app-store-badge.svg" },
] as const;

export async function Footer({ contacts: c }: { contacts: Contacts }) {
  const locale = await getLocale();
  const t = translator(locale);
  const content = contentFor(locale);
  const social = SOCIAL_KEYS.filter((k) => c[k]);
  const apps = APPS.filter((a) => c[a.key]);
  return (
    <footer className={s.footer}>
      <div className={`sv-container ${s.grid}`}>
        <div className={s.about}>
          <Link href="/" aria-label={STORE_NAME}>
            <Logo />
          </Link>
          <p>{t(STORE_TAGLINE)}</p>
          {social.length > 0 && (
            <div className={s.social}>
              {social.map((k) => (
                <a key={k} href={c[k]} target="_blank" rel="noopener" aria-label={t(LINKS[k].label)}>
                  <SocialIcon name={k} />
                </a>
              ))}
            </div>
          )}
          {apps.length > 0 && (
            <div className={s.apps}>
              {apps.map((a) => (
                <a key={a.key} href={c[a.key]} target="_blank" rel="noopener" aria-label={t(LINKS[a.key].label)}>
                  <Image src={a.image} alt="" width={124} height={40} unoptimized={a.image.endsWith(".svg")} />
                </a>
              ))}
            </div>
          )}
        </div>

        {content.footer.columns.map((col) => (
          <nav key={col.title} className={s.col} aria-label={col.title}>
            <h2>{col.title}</h2>
            <ul>
              {col.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href}>{l.title}</Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}

        <div className={s.col}>
          <h2>{t(c.phone || c.email ? "تواصل معنا" : "الدفع والتوصيل")}</h2>
          <ul>
            {c.phone && (
              <li>
                <a href={`tel:${c.phone}`}>
                  <bdi dir="ltr">{c.phone}</bdi>
                </a>
              </li>
            )}
            {c.email && (
              <li>
                <a href={`mailto:${c.email}`}>{c.email}</a>
              </li>
            )}
            {c.address && <li>{c.address}</li>}
            {c.hours && <li>{c.hours}</li>}
            <li>{t("الدفع نقداً عند الاستلام")}</li>
            <li>{t("التوصيل داخل الإمارات")}</li>
          </ul>
        </div>
      </div>
      <div className={`sv-container ${s.bottom}`}>
        <p>
          © <bdi>{STORE_NAME}</bdi> {t("جميع الحقوق محفوظة")}
        </p>
        {c.legal && <p>{c.legal}</p>}
      </div>
    </footer>
  );
}
