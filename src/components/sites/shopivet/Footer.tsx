import Image from "next/image";
import Link from "next/link";
import { content, EMAIL } from "./content";
import { MailIcon, PhoneIcon, SocialIcon } from "./icons";
import s from "./footer.module.css";

const { footer } = content;
const footerLogo = footer.images[0];
const PHONE_DISPLAY = "+971502907064";

export function Footer() {
  const [sections, policies] = footer.columns;
  return (
    <footer className={s.footer}>
      <div className={`sv-container ${s.grid}`}>
        <div className={s.about}>
          {footerLogo && (
            <Link href="/" aria-label="شوبيفيت">
              <Image src={footerLogo} alt="Shopivet" width={96} height={32} className={s.logo} />
            </Link>
          )}
          <p className={s.address}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M12 22s7-6.3 7-12a7 7 0 0 0-14 0c0 5.7 7 12 7 12z" />
              <circle cx="12" cy="10" r="2.5" />
            </svg>
            <span>
              الشارقة - الامارات العربية المتحدة
              <br />
              <span dir="ltr">LN. 803225, NOL-22-100000518, TRN:104416682300003</span>
              <br />
              <span dir="ltr">
                Under license of PHYTOCHEM LTD,1-75 Shelton Street, Covent Garden, London, UKR.N.13938076 - Prices
                include VAT
              </span>
            </span>
          </p>
          <a className={s.line} href={`mailto:${EMAIL}`}>
            <MailIcon />
            {EMAIL}
          </a>
          <a className={s.line} href={`tel:${PHONE_DISPLAY}`}>
            <PhoneIcon />
            <span dir="ltr">{PHONE_DISPLAY}</span>
          </a>
          <div className={s.social}>
            {footer.social.map((x) => (
              <a key={x.href} href={x.href} target="_blank" rel="noopener" aria-label={x.name}>
                <SocialIcon name={x.name} />
              </a>
            ))}
          </div>
          <div className={s.apps}>
            {footer.apps.map((a) =>
              a.image ? (
                <a key={a.href} href={a.href} target="_blank" rel="noopener" aria-label="حمّل التطبيق">
                  <Image src={a.image} alt="" width={124} height={40} unoptimized={a.image.endsWith(".svg")} />
                </a>
              ) : null,
            )}
          </div>
        </div>

        {[sections, policies].map((col) =>
          col ? (
            <nav key={col.title} className={s.col} aria-label={col.title}>
              <h3>{col.title}</h3>
              <ul>
                {col.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href}>{l.title}</Link>
                  </li>
                ))}
              </ul>
            </nav>
          ) : null,
        )}

        <div className={s.col}>
          <h3>الدفع والتوصيل</h3>
          <p className={s.newsText}>الدفع نقداً عند الاستلام، والتوصيل داخل الإمارات.</p>
        </div>
      </div>
      <div className={s.bottom}>
        <p className="sv-container">{footer.copyright}</p>
      </div>
    </footer>
  );
}
