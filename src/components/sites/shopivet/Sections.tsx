import Image from "next/image";
import Link from "next/link";
import { content, WHATSAPP_URL, type ProductSection as ProductSectionData } from "./content";
import { ArrowStart, WhatsAppIcon } from "./icons";
import { ProductCard } from "./ProductCard";
import { Reveal } from "./Reveal";
import { Slider, type SliderLayout } from "./Slider";
import s from "./sections.module.css";

/* ---------------------------------------------------------------- trust strip */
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
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="10" />
        <path d="M2 12h20" />
        <path d="M12 2a15 15 0 0 1 0 20a15 15 0 0 1 0-20z" />
      </svg>
    ),
  },
  { t: "دعم عبر واتساب", d: "فريق حقيقي وردود سريعة", icon: <WhatsAppIcon /> },
];

export function TrustStrip() {
  return (
    <Reveal className={`sv-container ${s.trustSection}`}>
      <section className={s.trustGrid} aria-label="مميزات التسوق معنا">
        {TRUST.map((x) => (
          <div key={x.t} className={s.trustItem}>
            <span className={s.trustIc}>{x.icon}</span>
            <span className={s.trustT}>
              <b>{x.t}</b>
              <span>{x.d}</span>
            </span>
          </div>
        ))}
      </section>
    </Reveal>
  );
}

/* ---------------------------------------------------------------- headings */
function LinedHeading({ children }: { children: React.ReactNode }) {
  return (
    <h2 className={s.linedHeading}>
      <span>{children}</span>
    </h2>
  );
}
function BarHeading({ children }: { children: React.ReactNode }) {
  return (
    <h2 className={s.barHeading}>
      <span>{children}</span>
    </h2>
  );
}

/* ---------------------------------------------------------------- shop by animal */
export function AnimalTiles() {
  const { heading, items } = content.animals;
  return (
    <Reveal as="section" className={`sv-container ${s.section}`}>
      <LinedHeading>{heading}</LinedHeading>
      <div className={s.animalRow}>
        {items.map((a) => (
          <Link key={a.href} href={a.href} className={s.animalTile}>
            {a.image && <Image src={a.image} alt={a.title} width={56} height={56} className={s.animalImg} />}
            <span>{a.title}</span>
          </Link>
        ))}
      </div>
    </Reveal>
  );
}

/* ---------------------------------------------------------------- shop by health problem */
export function HealthGrid() {
  const { heading, sub, all, items } = content.health;
  return (
    <Reveal as="section" className={`sv-container ${s.section}`}>
      <div className={s.healthHead}>
        <div>
          <h2>{heading}</h2>
          <p>{sub}</p>
        </div>
        <Link className={s.healthAll} href={all.href}>
          {all.title}
        </Link>
      </div>
      <div className={s.healthGrid}>
        {items.map((h) => (
          <Link key={h.href} href={h.href} className={s.healthTile}>
            {h.image && <Image src={h.image} alt="" width={56} height={56} />}
            <span>{h.title}</span>
          </Link>
        ))}
      </div>
    </Reveal>
  );
}

/* ---------------------------------------------------------------- product sliders */
export const DEALS_LAYOUT: SliderLayout = { per: [2, 3, 5], gap: [15, 15, 30] };
export const SIX_LAYOUT: SliderLayout = { per: [2, 3, 6], gap: [15, 15, 30] };

export function ProductSection({ data, layout = SIX_LAYOUT }: { data: ProductSectionData; layout?: SliderLayout }) {
  if (!data.items.length) return null;
  return (
    <Reveal as="section" className={`sv-container ${s.section}`}>
      <BarHeading>{data.heading}</BarHeading>
      <Slider layout={layout} label={data.heading}>
        {data.items.map((p) => (
          <ProductCard key={p.href} product={p} />
        ))}
      </Slider>
      {data.viewAll && (
        <div className={s.viewAllWrap}>
          <Link href={data.viewAll.href} className={s.viewAll}>
            {data.viewAll.title}
          </Link>
        </div>
      )}
    </Reveal>
  );
}

/* ---------------------------------------------------------------- WhatsApp CTA */
export function Rescuers() {
  const r = content.rescue;
  return (
    <Reveal className={`sv-container ${s.section}`}>
      <section className={s.rb}>
        <div className={s.rbImg}>
          <Image src={r.image} alt={r.imageAlt} fill sizes="(min-width:768px) 42vw, 100vw" />
        </div>
        <div className={s.rbTxt}>
          <span className={s.rbPill}>{r.pill}</span>
          <h2>{r.heading}</h2>
          <p>{r.body}</p>
          <ul className={s.rbPts}>
            {r.points.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
          <Link href={r.cta.href} className={s.rbBtn}>
            {r.cta.title}
            <ArrowStart width={18} height={18} />
          </Link>
        </div>
      </section>
    </Reveal>
  );
}

export function WhatsAppCta() {
  return (
    <Reveal className={`sv-container ${s.section}`}>
      <section className={s.wa}>
        <div className={s.waL}>
          <span className={s.waIc}>
            <WhatsAppIcon />
          </span>
          <div>
            <h2>لست متأكداً مما يحتاجه حيوانك؟</h2>
            <p>اسأل فريقنا على واتساب — نساعدك في اختيار المنتج المناسب، أو نستلم طلبك مباشرة.</p>
          </div>
        </div>
        <a className={s.waBtn} href={WHATSAPP_URL} target="_blank" rel="noopener">
          <WhatsAppIcon />
          راسلنا على واتساب
        </a>
      </section>
    </Reveal>
  );
}

/* ---------------------------------------------------------------- brands */
export function Brands() {
  const { heading, items } = content.brands;
  return (
    <Reveal as="section" className={`sv-container ${s.section}`}>
      <div className={s.brands}>
        <div className={s.brandsTitle}>
          <span className={s.brandsLine} aria-hidden="true" />
          <h2>{heading}</h2>
        </div>
        <Slider layout={{ per: [4.1, 5.4, 6.3], gap: [10, 15, 30] }} label={heading} dots={false} className={s.brandsSlider}>
          {items.map((b) => (
            <Link key={b.href} href={b.href} className={s.brandTile} aria-label={b.title}>
              {b.image && <Image src={b.image} alt={b.title} width={160} height={160} />}
            </Link>
          ))}
        </Slider>
      </div>
    </Reveal>
  );
}

/* ---------------------------------------------------------------- blog */
export function Blog() {
  const { heading, items } = content.blog;
  return (
    <Reveal as="section" className={`sv-container ${s.section}`}>
      <BarHeading>{heading}</BarHeading>
      <Slider layout={{ per: [2, 3, 2], gap: [15, 15, 30] }} label={heading}>
        {items.map((a) => (
          <article key={a.href} className={s.article}>
            <Link href={a.href} className={s.articleThumb}>
              {a.image && <Image src={a.image} alt={a.title} width={400} height={400} />}
            </Link>
            <div className={s.articleInfo}>
              <h3>
                <Link href={a.href}>{a.title}</Link>
              </h3>
              <p>{a.excerpt}</p>
              <Link href={a.href} className={s.readMore}>
                متابعة القراءة
                <ArrowStart />
              </Link>
            </div>
          </article>
        ))}
      </Slider>
    </Reveal>
  );
}

/* ---------------------------------------------------------------- why shopivet */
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

export function WhyShopivet() {
  return (
    <Reveal className={`sv-container ${s.section}`}>
      <section className={s.wy}>
        <h2>لماذا شوبيفيت؟</h2>
        <p className={s.wySub}>السوق البيطري بين يديك — بالعناية التي تستحقها حيواناتك.</p>
        <div className={s.wyGrid}>
          {WHY.map((w) => (
            <div key={w.t} className={s.wyCard}>
              <span className={s.wyIc}>{w.icon}</span>
              <div>
                <h3>{w.t}</h3>
                <p>{w.d}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </Reveal>
  );
}
