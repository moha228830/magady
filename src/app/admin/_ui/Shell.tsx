"use client";

import {
  ChartColumn,
  CircleUser,
  ExternalLink,
  FileText,
  FolderTree,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Palette,
  PawPrint,
  Settings,
  ShoppingBag,
  Star,
  TicketPercent,
  UserCog,
  Users,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Logo } from "@/components/Logo";
import { mayUse, ROLES, type Area, type Role } from "@/domain/staff";
import { OrderWatch } from "./OrderWatch";
import s from "./shell.module.css";

export interface Waiting {
  latest: number;
  orders: number;
  reviews: number;
  rescuers: number;
}
type Item = { href: string; area: Area; title: string; icon: LucideIcon; badge?: keyof Waiting };
const MENU: { title: string; items: Item[] }[] = [
  {
    title: "البيع",
    items: [
      { href: "/admin", area: "reports", title: "نظرة عامة", icon: LayoutDashboard },
      { href: "/admin/orders", area: "orders", title: "الطلبات", icon: ShoppingBag, badge: "orders" },
      { href: "/admin/customers", area: "customers", title: "العملاء", icon: Users },
    ],
  },
  {
    title: "المتجر",
    items: [
      { href: "/admin/products", area: "catalog", title: "المنتجات والمخزون", icon: Package },
      { href: "/admin/collections", area: "catalog", title: "الأقسام", icon: FolderTree },
      { href: "/admin/discounts", area: "marketing", title: "أكواد الخصم", icon: TicketPercent },
      { href: "/admin/rescuers", area: "marketing", title: "منقذو الحيوانات", icon: PawPrint, badge: "rescuers" },
      { href: "/admin/reviews", area: "catalog", title: "التقييمات", icon: Star, badge: "reviews" },
      { href: "/admin/brand", area: "settings", title: "الهوية والتواصل", icon: Palette },
      { href: "/admin/texts", area: "settings", title: "نصوص الصفحات", icon: FileText },
    ],
  },
  {
    title: "المتابعة",
    items: [
      { href: "/admin/reports", area: "reports", title: "التقارير", icon: ChartColumn },
      { href: "/admin/activity", area: "activity", title: "سجل النشاط", icon: History },
      { href: "/admin/staff", area: "staff", title: "الموظفون", icon: UserCog },
      { href: "/admin/settings", area: "settings", title: "الإعدادات", icon: Settings },
      { href: "/admin/account", area: "account", title: "حسابي", icon: CircleUser },
    ],
  },
];

export function Brand() {
  return (
    <div className={s.brand}>
      <Logo />
      <small>لوحة التحكم</small>
    </div>
  );
}

/** The menu shows what the account may open; each page checks it again on the server. */
export function Shell({ waiting, me, logout, children }: {
  waiting: Waiting;
  me: { name: string; role: Role; locked: boolean };
  logout: () => Promise<void>;
  children: ReactNode;
}) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const close = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [open]);
  const isOn = (href: string) => (href === "/admin" ? path === href : path === href || path.startsWith(`${href}/`));
  const may = (area: Area) => mayUse(me.role, area) && (!me.locked || area === "account");
  const menu = MENU.map((g) => ({ ...g, items: g.items.filter((i) => may(i.area)) })).filter((g) => g.items.length);
  const title = MENU.flatMap((g) => g.items).find((i) => isOn(i.href))?.title ?? "لوحة التحكم";
  return (
    <>
      {may("orders") && <OrderWatch latest={waiting.latest} />}
      <div className={s.bar}>
        <button type="button" className={s.icon} onClick={() => setOpen(true)} aria-label="القائمة" aria-expanded={open}>
          <Menu />
        </button>
        <strong>{title}</strong>
        {may("orders") && waiting.orders > 0 && (
          <Link href="/admin/orders?status=pending" className={s.dot} aria-label={`${waiting.orders} طلب بانتظار التأكيد`}>
            {waiting.orders}
          </Link>
        )}
      </div>
      {open && <button type="button" className={s.shade} onClick={() => setOpen(false)} aria-label="إغلاق القائمة" />}
      <aside className={`${s.side} ${open ? s.open : ""}`}>
        <Brand />
        {menu.map((g) => (
          <nav key={g.title} className={s.group} aria-label={g.title}>
            <h2>{g.title}</h2>
            {g.items.map(({ href, title, icon: Icon, badge }) => (
              <Link key={href} href={href} className={s.link} aria-current={isOn(href) ? "page" : undefined} onClick={() => setOpen(false)}>
                <Icon aria-hidden="true" />
                {title}
                {badge && waiting[badge] > 0 && <span className={s.dot}>{waiting[badge]}</span>}
              </Link>
            ))}
          </nav>
        ))}
        <div className={s.foot}>
          <p className={s.who}>
            {me.name}
            {me.role !== "owner" && <small>{ROLES[me.role].label}</small>}
          </p>
          <Link href="/" target="_blank" className={s.link}>
            <ExternalLink aria-hidden="true" />
            فتح المتجر
          </Link>
          <form action={logout}>
            <button className={s.link}>
              <LogOut aria-hidden="true" />
              خروج
            </button>
          </form>
        </div>
      </aside>
      <div className={s.content}>
        <main className={s.main}>{children}</main>
      </div>
    </>
  );
}
