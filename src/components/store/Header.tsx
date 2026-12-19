"use client";

import { BASE } from "@/lib/base-path";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { STORE_NAME } from "@/domain/brand";
import { ASK_ABOUT_PRODUCT, whatsappUrl, type Contacts } from "@/domain/contacts";
import { Logo } from "../Logo";
import { content, type MenuNode } from "./content";
import {
  CartIcon,
  ChevronDown,
  ChevronStart,
  CloseIcon,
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
const DEALS = "عروض";
const NAV_ORDER = ["الطعام", "الصحة", "تسوق حسب المرض", "المقالات", "منقذي", DEALS];
const place = (n: MenuNode) => NAV_ORDER.findIndex((t) => n.title.startsWith(t));
const nav = [...header.nav].sort((a, b) => place(a) - place(b));

interface SpeechRecognitionLike {
  lang: string;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  start: () => void;
}
type SpeechCtor = new () => SpeechRecognitionLike;
const noopSubscribe = () => () => {};

function SearchForm({ className = "" }: { className?: string }) {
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
      <SearchIcon className={s.searchIcon} />
      <input
        ref={input}
        type="search"
        name="q"
        placeholder="ابحث عن دواء أو طعام"
        aria-label="ابحث عن المنتجات"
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
  return n > 0 && <span className={s.count}>{n > 99 ? "99+" : n}</span>;
}

/** Cart icon: opens the cart drawer (falls back to /cart without JS). */
function CartLink() {
  const n = useCartCount();
  return (
    <Link
      href="/cart"
      className={`${s.round} ${s.cart}`}
      aria-label={`عربة التسوق، ${n} منتج`}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        cart.open();
      }}
    >
      <CartIcon />
      <span className={s.cartWord}>السلة</span>
      <Count n={n} />
    </Link>
  );
}

function WishlistLink() {
  const n = useWishlistCount();
  return (
    <Link href="/search?view=wishlist" className={`${s.round} ${s.wish}`} aria-label={`قائمة الأمنيات، ${n} منتج`}>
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
        كل الأقسام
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
  const deals = item.title.startsWith(DEALS);
  return (
    <li className={s.navItem}>
      <Link href={item.href} className={`${s.navLink} ${deals ? s.navDeals : ""}`}>
        {deals ? "العروض" : item.title}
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

export function Header({ contacts }: { contacts: Contacts }) {
  const [drawer, setDrawer] = useState(false);
  const [tab, setTab] = useState<"menu" | "cats">("cats");
  const whatsapp = whatsappUrl(contacts, ASK_ABOUT_PRODUCT);
  const { phone, email } = contacts;

  useEffect(() => {
    document.body.style.overflow = drawer ? "hidden" : "";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setDrawer(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drawer]);

  const search = () => {
    window.scrollTo({ top: 0 });
    document.querySelector<HTMLInputElement>(`.${s.phoneSearch} input`)?.focus({ preventScroll: true });
  };

  return (
    <>
      <header className={s.header}>
        <div className={`sv-container ${s.top}`}>
          <button type="button" className={`${s.round} ${s.menu}`} aria-label="القائمة" onClick={() => setDrawer(true)}>
            <MenuIcon />
          </button>
          <Link href="/" className={s.logo} aria-label={STORE_NAME}>
            <Logo />
          </Link>
          <SearchForm className={s.deskSearch} />
          <div className={s.actions}>
            <WishlistLink />
            <CartLink />
          </div>
        </div>
        <div className={`sv-container ${s.row2}`}>
          <CategoriesMenu />
          <nav aria-label="القائمة الرئيسية" className={s.nav}>
            <ul>
              {nav.map((n) => (
                <NavItem key={n.href} item={n} />
              ))}
            </ul>
          </nav>
          {phone && (
            <a href={`tel:${phone}`} className={s.phone}>
              <PhoneIcon />
              <bdi dir="ltr">{phone}</bdi>
            </a>
          )}
        </div>
      </header>
      {/* on a phone the search scrolls away with the page, so the fixed bar stays low */}
      <div className={s.phoneSearch}>
        <div className="sv-container">
          <SearchForm />
        </div>
      </div>

      {/* mobile drawer */}
      <div className={`${s.overlay} ${drawer ? s.overlayOpen : ""}`} onClick={() => setDrawer(false)} aria-hidden="true" />
      <aside className={`${s.drawer} ${drawer ? s.drawerOpen : ""}`} aria-label="القائمة" aria-hidden={!drawer} inert={!drawer}>
        <div className={s.drawerHead}>
          <Logo />
          <button type="button" className={s.round} aria-label="إغلاق" onClick={() => setDrawer(false)}>
            <CloseIcon />
          </button>
        </div>
        <div className={s.tabs} role="tablist">
          <button type="button" role="tab" aria-selected={tab === "cats"} onClick={() => setTab("cats")}>
            الأقسام
          </button>
          <button type="button" role="tab" aria-selected={tab === "menu"} onClick={() => setTab("menu")}>
            القائمة
          </button>
        </div>
        <div className={s.drawerBody} onClick={(e) => (e.target as HTMLElement).closest("a") && setDrawer(false)}>
          {tab === "menu" ? <DrawerTree items={nav} /> : <DrawerTree items={header.animals} />}
          {(phone || email) && (
            <div className={s.drawerContact}>
              {phone && (
                <a href={`tel:${phone}`}>
                  <PhoneIcon />
                  <bdi dir="ltr">{phone}</bdi>
                </a>
              )}
              {email && (
                <a href={`mailto:${email}`}>
                  <MailIcon />
                  {email}
                </a>
              )}
            </div>
          )}
        </div>
      </aside>

      {/* bottom bar on phones and tablets, floating WhatsApp on wide screens */}
      <nav className={s.toolbar} aria-label="شريط الجوال">
        <Link href="/">
          <HomeIcon />
          الرئيسية
        </Link>
        <button type="button" onClick={search}>
          <SearchIcon />
          البحث
        </button>
        <Link href="/search?view=wishlist">
          <HeartIcon />
          الأمنيات
        </Link>
        {whatsapp ? (
          <a href={whatsapp} target="_blank" rel="noopener">
            <WhatsAppIcon />
            واتساب
          </a>
        ) : (
          <Link href="/pages/contact">
            <MailIcon />
            تواصل
          </Link>
        )}
      </nav>
      {whatsapp && (
        <a href={whatsapp} target="_blank" rel="noopener" className={s.waFloat} aria-label="تواصل معنا على واتساب">
          <WhatsAppIcon />
        </a>
      )}
    </>
  );
}
