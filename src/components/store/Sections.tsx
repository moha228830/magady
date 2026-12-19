import { getLocale, getT } from "@/i18n/server";
import Image from "next/image";
import { Link } from "@/i18n/client";
import { STORE_NAME } from "@/domain/brand";
import type { Product } from "@/lib/catalog";
import { LogoMark } from "../Logo";
import { translator } from "@/i18n/translate";
import { contentFor, type Link as LinkData } from "./content";
import { ArrowStart, TruckIcon, WhatsAppIcon } from "./icons";
import { ProductCard } from "./ProductCard";
import { Slider, type SliderLayout } from "./Slider";
import s from "./sections.module.css";

/** Every section opens the same way: a large title and, when there is more to see, a link beside it. */
function Head({ title, sub, more }: { title: string; sub?: string; more?: LinkData | null }) {
  return (
    <div className={s.head}>
      <div>
        <h2>{title}</h2>
        {sub && <p>{sub}</p>}
      </div>
      {more && (
        <Link href={more.href} className={s.more}>
          {more.title}
          <ArrowStart />
        </Link>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------- promises under the hero */
const TRUST = [
  {
    t: "صيدلية بيطرية مرخصة",
    d: "منتجات أصلية من موردين معتمدين",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        <path d="m9 12 2 2 4-4" />
      </svg>
    ),
  },
  {
    t: "الدفع عند الاستلام",
    d: "ادفع نقداً لما يوصلك طلبك",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="2" y="6" width="20" height="13" rx="2" />
        <path d="M2 10h20" />
        <path d="M6 15h4" />
      </svg>
    ),
  },
  {
    t: "توصيل سريع",
    d: "2–3 أيام عمل داخل الإمارات",
    icon: <TruckIcon />,
  },
];

const CHAT = { t: "دعم عبر واتساب", d: "فريق حقيقي وردود سريعة", icon: <WhatsAppIcon /> };

export async function TrustStrip({ chat }: { chat: boolean }) {
  const t = await getT();
  return (
    <section className={`sv-container ${s.trust}`} aria-label={t("مميزات التسوق معنا")}>
      {(chat ? [...TRUST, CHAT] : TRUST).map((x) => (
        <div key={x.t} className={s.trustItem}>
          {x.icon}
          <p>
            <b>{t(x.t)}</b>
            {t(x.d)}
          </p>
        </div>
      ))}
    </section>
  );
}

/* ---------------------------------------------------------------- shop by animal */
export async function AnimalTiles() {
  const locale = await getLocale();
  const t = translator(locale);
  const content = contentFor(locale);
  return (
    <section className={`sv-container ${s.section}`}>
      <Head title={t("لمن تتسوّق اليوم؟")} />
      <div className={s.animals}>
        {content.animals.items.map((a) => (
          <Link key={a.href} href={a.href} className={s.animal}>
            <span className={s.ears}>{a.image && <Image src={a.image} alt="" width={120} height={120} />}</span>
            {a.title}
          </Link>
        ))}
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- shop by health problem */
export async function HealthGrid() {
  const locale = await getLocale();
  const t = translator(locale);
  const content = contentFor(locale);
  const { all, items } = content.health;
  return (
    <section className={`sv-container ${s.section}`}>
      <div className={s.health}>
        <h2>
          {t("ابدأ من الحالة،")}
          <br />
          {t("لا من اسم الدواء")}
        </h2>
        <div className={s.pills}>
          {items.map((h) => (
            <Link key={h.href} href={h.href}>
              {h.title}
            </Link>
          ))}
          <Link href={all.href} className={s.allPill}>
            {all.title}
          </Link>
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- products */
const LAYOUT: SliderLayout = { per: [2, 3, 5], gap: [14, 20, 24] };

export function ProductSection({ heading, items, more }: { heading: string; items: Product[]; more?: LinkData | null }) {
  if (!items.length) return null;
  return (
    <section className={`sv-container ${s.section}`}>
      <Head title={heading} more={more} />
      <Slider layout={LAYOUT} label={heading}>
        {items.map((p) => (
          <ProductCard key={p.href} product={p} />
        ))}
      </Slider>
    </section>
  );
}

/* ---------------------------------------------------------------- rescuers and WhatsApp */
export async function Rescuers() {
  const locale = await getLocale();
  const t = translator(locale);
  const content = contentFor(locale);
  const r = content.rescue;
  return (
    <section className={`sv-container ${s.section}`}>
      <div className={s.rescue}>
        <LogoMark className={s.rescueMark} />
        <div className={s.rescueText}>
          <h2>{r.heading}</h2>
          <p>{r.body}</p>
          <Link href={r.cta.href} className={s.accentBtn}>
            {r.cta.title}
            <ArrowStart />
          </Link>
        </div>
        <p className={s.rescueOff}>
          {t("خصم دائم")}
          <b dir="ltr">10%</b>
        </p>
      </div>
    </section>
  );
}

/** `href`: the store's chat, or null when it has no WhatsApp number; then there is nothing to show. */
export async function WhatsAppCta({ href }: { href: string | null }) {
  const t = await getT();
  if (!href) return null;
  return (
    <section className={`sv-container ${s.section}`}>
      <div className={s.wa}>
        <div>
          <h2>{t("لست متأكداً مما يحتاجه حيوانك؟")}</h2>
          <p>{t("اسأل فريقنا على واتساب: نساعدك في اختيار المنتج المناسب، أو نستلم طلبك مباشرة.")}</p>
        </div>
        <a className={s.accentBtn} href={href} target="_blank" rel="noopener">
          <WhatsAppIcon />
          {t("راسلنا على واتساب")}
        </a>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- brands */
export async function Brands() {
  const locale = await getLocale();
  const content = contentFor(locale);
  const { heading, items } = content.brands;
  return (
    <section className={`sv-container ${s.section}`}>
      <Head title={heading} />
      <Slider layout={{ per: [3.3, 5.4, 8], gap: [12, 16, 18] }} label={heading} dots={false}>
        {items.map((b) => (
          <Link key={b.href} href={b.href} className={s.brand} aria-label={b.title}>
            {b.image && <Image src={b.image} alt={b.title} width={160} height={160} />}
          </Link>
        ))}
      </Slider>
    </section>
  );
}

/* ---------------------------------------------------------------- blog */
export async function Blog() {
  const locale = await getLocale();
  const t = translator(locale);
  const content = contentFor(locale);
  const { heading, items } = content.blog;
  return (
    <section className={`sv-container ${s.section}`}>
      <Head title={heading} more={{ title: t("كل المقالات"), href: "/blogs/news" }} />
      <Slider layout={{ per: [1.25, 2.3, 3], gap: [16, 20, 28] }} label={heading}>
        {items.map((a) => (
          <article key={a.href} className={s.article}>
            <Link href={a.href} className={s.articlePhoto} tabIndex={-1} aria-hidden="true">
              {a.image && <Image src={a.image} alt="" width={400} height={400} />}
            </Link>
            <h3>
              <Link href={a.href}>{a.title}</Link>
            </h3>
            <p>{a.excerpt}</p>
          </article>
        ))}
      </Slider>
    </section>
  );
}

/* ---------------------------------------------------------------- why this store */
const WHY = [
  {
    t: "صيدلية بيطرية مرخصة",
    d: "منتجات بيطرية أصلية ومضمونة",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 2 4 5v6c0 5 3.4 9.3 8 11 4.6-1.7 8-6 8-11V5z" />
        <path d="m9 12 2 2 4-4" />
      </svg>
    ),
  },
  {
    t: "التشكيلة الأكثر تنوعاً",
    d: "أكثر من 25,000 منتج من 400+ علامة تجارية لكل الحيوانات — من الحيوانات الأليفة إلى الخيول والإبل والصقور.",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="3" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="3" width="7" height="7" rx="1.5" />
        <rect x="3" y="14" width="7" height="7" rx="1.5" />
        <rect x="14" y="14" width="7" height="7" rx="1.5" />
      </svg>
    ),
  },
  {
    t: "توصيل سريع",
    d: "يصلك طلبك خلال 2–3 أيام عمل أينما كنت في الإمارات.",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M1 3h15v13H1z" />
        <path d="M16 8h4l3 3v5h-7z" />
        <circle cx="5.5" cy="18.5" r="2.5" />
        <circle cx="18.5" cy="18.5" r="2.5" />
      </svg>
    ),
  },
];

export async function WhyUs() {
  const locale = await getLocale();
  const t = translator(locale);
  return (
    <section className={`sv-container ${s.section}`}>
      <Head title={t("لماذا {store}؟", { store: STORE_NAME })} />
      <div className={s.why}>
        {WHY.map((w) => (
          <div key={w.t}>
            {w.icon}
            <h3>{t(w.t)}</h3>
            <p>{t(w.d)}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
