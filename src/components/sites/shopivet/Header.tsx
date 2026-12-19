"use client";

import { BASE } from "@/lib/base-path";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { content, EMAIL, PHONE, WHATSAPP_URL, type MenuNode } from "./content";
import {
  CartIcon,
  ChevronDown,
  ChevronStart,
  CloseIcon,
  FireIcon,
  HeartIcon,
  HomeIcon,
  MailIcon,
  MenuIcon,
  MicIcon,
  PhoneIcon,
  SearchIcon,
  WhatsAppIcon,
} from "./icons";
import { cart, useCartCount } from "./cart-store";
import { useWishlistCount } from "./ProductCard";
import s from "./header.module.css";

const { header } = content;
/** Order the source shows in row 2 (theme sets it with CSS `order`). */
const NAV_ORDER = ["الصحة", "تسوق حسب المرض", "الطعام", "المقالات", "عروض"];
const nav = [...header.nav].sort(
  (a, b) => NAV_ORDER.findIndex((t) => a.title.startsWith(t)) - NAV_ORDER.findIndex((t) => b.title.startsWith(t)),
);

interface SpeechRecognitionLike {
  lang: string;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  start: () => void;
}
type SpeechCtor = new () => SpeechRecognitionLike;
const noopSubscribe = () => () => {};

function SearchForm({ className = "", autoFocus = false }: { className?: string; autoFocus?: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const canSpeak = useSyncExternalStore(
    noopSubscribe,
    () => {
      const w = window as unknown as { SpeechRecognition?: SpeechCtor; webkitSpeechRecognition?: SpeechCtor };
      return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
    },
    () => false,
  );
  const speak = () => {
    const w = window as unknown as { SpeechRecognition?: SpeechCtor; webkitSpeechRecognition?: SpeechCtor };
    const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Ctor) return;
    const r = new Ctor();
    r.lang = "ar-AE";
    r.onresult = (e) => {
      const text = e.results[0]?.[0]?.transcript ?? "";
      if (input.current) {
        input.current.value = text;
        input.current.form?.requestSubmit();
      }
    };
    r.start();
  };
  return (
    <form action={`${BASE}/search`} method="get" role="search" className={`${s.search} ${className}`}>
      <input
        ref={input}
        type="search"
        name="q"
        placeholder="ابحث عن المنتجات"
        aria-label="ابحث عن المنتجات"
        autoFocus={autoFocus}
        className={s.searchInput}
      />
      <span className={s.searchTools}>
        {canSpeak && (
          <button type="button" className={s.searchTool} aria-label="ابحث بالصوت" onClick={speak}>
            <MicIcon />
          </button>
        )}
        <button type="submit" className={s.searchSubmit} aria-label="بحث">
          <SearchIcon />
        </button>
      </span>
    </form>
  );
}

function Count({ n }: { n: number }) {
  return <span className={s.count}>{n > 99 ? "99+" : n}</span>;
}

/** Cart icon: opens the cart drawer (falls back to /cart without JS). */
function CartLink() {
  const n = useCartCount();
  return (
    <Link
      href="/cart"
      className={s.iconBtn}
      aria-label={`عربة التسوق، ${n} منتج`}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        cart.open();
      }}
    >
      <CartIcon />
      <Count n={n} />
    </Link>
  );
}

function WishlistLink() {
  const n = useWishlistCount();
  return (
    <Link href="/search?view=wishlist" className={s.iconBtn} aria-label={`قائمة الأمنيات، ${n} منتج`}>
      <HeartIcon />
      <Count n={n} />
    </Link>
  );
}

function CategoriesMenu() {
  return (
    <div className={s.cats}>
      <Link href="/collections/all" className={s.catsButton}>
        <MenuIcon />
        تسوق حسب نوع الحيوان
      </Link>
      <ul className={s.catsList}>
        {header.animals.map((a) => (
          <li key={a.href} className={s.catsItem}>
            <Link href={a.href} className={s.catsLink}>
              {a.title}
              {a.children?.length ? <ChevronStart className={s.catsChevron} /> : null}
            </Link>
            {a.children?.length ? (
              <div className={s.flyout}>
                <Link href={a.href} className={s.flyoutTitle}>
                  {a.title}
                </Link>
                <div className={s.flyoutGrid}>
                  {a.children.map((g) => (
                    <div key={g.href + g.title} className={s.flyoutGroup}>
                      <Link href={g.href} className={s.flyoutGroupTitle}>
                        {g.title}
                      </Link>
                      {g.children?.length ? (
                        <ul>
                          {g.children.map((c) => (
                            <li key={c.href + c.title}>
                              <Link href={c.href}>{c.title}</Link>
                            </li>
                          ))}
                        </ul>
                      ) : null}
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  );
}

function NavItem({ item }: { item: MenuNode }) {
  const isDeals = item.title.startsWith("عروض");
  return (
    <li className={s.navItem}>
      <Link href={item.href} className={`${s.navLink} ${isDeals ? s.navDeals : ""}`}>
        {isDeals && <FireIcon className={s.fire} />}
        {isDeals ? "عروض" : item.title}
        {isDeals && <span className={s.newBadge}>جديد</span>}
        {item.children?.length ? <ChevronDown className={s.navChevron} /> : null}
      </Link>
      {item.children?.length ? (
        <ul className={s.dropdown}>
          {item.children.map((c) => (
            <li key={c.href + c.title}>
              <Link href={c.href}>{c.title}</Link>
            </li>
          ))}
        </ul>
      ) : null}
    </li>
  );
}

function DrawerTree({ items }: { items: MenuNode[] }) {
  return (
    <ul className={s.tree}>
      {items.map((n) =>
        n.children?.length ? (
          <li key={n.href + n.title}>
            <details>
              <summary>
                <Link href={n.href}>{n.title}</Link>
                <ChevronDown className={s.treeChevron} />
              </summary>
              <DrawerTree items={n.children} />
            </details>
          </li>
        ) : (
          <li key={n.href + n.title}>
            <Link href={n.href}>{n.title}</Link>
          </li>
        ),
      )}
    </ul>
  );
}

export function Header() {
  const [drawer, setDrawer] = useState(false);
  const [tab, setTab] = useState<"menu" | "cats">("menu");
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    document.body.style.overflow = drawer ? "hidden" : "";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setDrawer(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drawer]);

  const logo = (
    <Link href="/" className={s.logo} aria-label="شوبيفيت">
      <Image src={header.logo} alt="Shopivet" width={300} height={98} priority className={s.logoImg} />
    </Link>
  );
  const currency = (
    <span className={s.currency} aria-label="العملة: درهم إماراتي">
      AED
    </span>
  );

  return (
    <>
      <header className={s.header}>
        {/* ---------- desktop (≥1150px) ---------- */}
        <div className={`sv-container ${s.desk}`}>
          <div className={s.row1}>
            {logo}
            <SearchForm className={s.deskSearch} />
            <div className={s.actions}>
              {currency}
              <WishlistLink />
              <CartLink />
            </div>
          </div>
          <div className={s.row2}>
            <CategoriesMenu />
            <nav aria-label="القائمة الرئيسية" className={s.nav}>
              <ul>
                {nav.map((n) => (
                  <NavItem key={n.href} item={n} />
                ))}
              </ul>
            </nav>
            <div className={s.contact}>
              <a href={`mailto:${EMAIL}`} className={s.contactPill}>
                <MailIcon />
                راسلنا
              </a>
              <a href={`tel:${PHONE}`} className={s.contactPill} dir="ltr">
                <PhoneIcon />
                {PHONE}
              </a>
            </div>
          </div>
        </div>

        {/* ---------- mobile + tablet (<1150px) ---------- */}
        <div className={`sv-container ${s.mob}`}>
          <div className={s.mobStart}>
            <button type="button" className={s.iconBtn} aria-label="القائمة" onClick={() => setDrawer(true)}>
              <MenuIcon />
            </button>
          </div>
          <div className={s.mobLogo}>{logo}</div>
          <div className={s.mobEnd}>
            {currency}
            <button
              type="button"
              className={s.iconBtn}
              aria-label="البحث"
              aria-expanded={searchOpen}
              onClick={() => setSearchOpen((v) => !v)}
            >
              <SearchIcon />
            </button>
            <CartLink />
          </div>
        </div>
        {searchOpen && (
          <div className={`sv-container ${s.mobSearch}`}>
            <SearchForm autoFocus />
          </div>
        )}
      </header>

      {/* mobile drawer */}
      <div className={`${s.overlay} ${drawer ? s.overlayOpen : ""}`} onClick={() => setDrawer(false)} aria-hidden="true" />
      <aside className={`${s.drawer} ${drawer ? s.drawerOpen : ""}`} aria-label="القائمة" aria-hidden={!drawer} inert={!drawer}>
        <div className={s.drawerHead}>
          <div className={s.tabs} role="tablist">
            <button type="button" role="tab" aria-selected={tab === "menu"} onClick={() => setTab("menu")}>
              القائمة
            </button>
            <button type="button" role="tab" aria-selected={tab === "cats"} onClick={() => setTab("cats")}>
              الأقسام
            </button>
          </div>
          <button type="button" className={s.iconBtn} aria-label="إغلاق" onClick={() => setDrawer(false)}>
            <CloseIcon />
          </button>
        </div>
        <div className={s.drawerBody} onClick={(e) => (e.target as HTMLElement).closest("a") && setDrawer(false)}>
          {tab === "menu" ? <DrawerTree items={nav} /> : <DrawerTree items={header.animals} />}
          <div className={s.drawerContact}>
            <a href={`tel:${PHONE}`} dir="ltr">
              <PhoneIcon /> {PHONE}
            </a>
            <a href={`mailto:${EMAIL}`}>
              <MailIcon /> {EMAIL}
            </a>
          </div>
        </div>
      </aside>

      {/* bottom toolbar (<1150px) and floating WhatsApp (≥1150px) */}
      <nav className={s.toolbar} aria-label="شريط الجوال">
        <Link href="/">
          <HomeIcon />
          الرئيسية
        </Link>
        <Link href="/search?view=wishlist">
          <HeartIcon />
          المفضلة
        </Link>
        <button type="button" onClick={() => { setSearchOpen(true); window.scrollTo({ top: 0, behavior: "smooth" }); }}>
          <SearchIcon />
          البحث
        </button>
        <a href={WHATSAPP_URL} target="_blank" rel="noopener">
          <span className={s.chatIcon}>
            <WhatsAppIcon />
          </span>
          دردش معنا
        </a>
      </nav>
      <a href={WHATSAPP_URL} target="_blank" rel="noopener" className={s.waFloat} aria-label="تواصل معنا على واتساب">
        <WhatsAppIcon />
      </a>
    </>
  );
}
