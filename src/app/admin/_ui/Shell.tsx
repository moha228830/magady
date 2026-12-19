"use client";

import {
  ChartColumn,
  ExternalLink,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  PawPrint,
  Settings,
  ShoppingBag,
  Star,
  TicketPercent,
  Users,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { OrderWatch } from "./OrderWatch";
import s from "./shell.module.css";

export interface Waiting {
  latest: number;
  orders: number;
  reviews: number;
  rescuers: number;
}
type Item = { href: string; title: string; icon: LucideIcon; badge?: keyof Waiting };
const MENU: { title: string; items: Item[] }[] = [
  {
    title: "البيع",
    items: [
      { href: "/admin", title: "نظرة عامة", icon: LayoutDashboard },
      { href: "/admin/orders", title: "الطلبات", icon: ShoppingBag, badge: "orders" },
      { href: "/admin/customers", title: "العملاء", icon: Users },
    ],
  },
  {
    title: "المتجر",
    items: [
      { href: "/admin/products", title: "المنتجات والمخزون", icon: Package },
      { href: "/admin/discounts", title: "أكواد الخصم", icon: TicketPercent },
      { href: "/admin/rescuers", title: "منقذو الحيوانات", icon: PawPrint, badge: "rescuers" },
      { href: "/admin/reviews", title: "التقييمات", icon: Star, badge: "reviews" },
    ],
  },
  {
    title: "المتابعة",
    items: [
      { href: "/admin/reports", title: "التقارير", icon: ChartColumn },
      { href: "/admin/activity", title: "سجل النشاط", icon: History },
      { href: "/admin/settings", title: "الإعدادات", icon: Settings },
    ],
  },
];

export function Brand() {
  return (
    <div className={s.brand}>
      <span aria-hidden="true">
        <PawPrint />
      </span>
      <div>
        شوبيفيت
        <small>لوحة التحكم</small>
      </div>
    </div>
  );
}

export function Shell({ waiting, logout, children }: { waiting: Waiting; logout: () => Promise<void>; children: ReactNode }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const isOn = (href: string) => (href === "/admin" ? path === href : path === href || path.startsWith(`${href}/`));
  const title = MENU.flatMap((g) => g.items).find((i) => isOn(i.href))?.title ?? "لوحة التحكم";
  return (
    <>
      <OrderWatch latest={waiting.latest} />
      <div className={s.bar}>
        <button type="button" className={s.icon} onClick={() => setOpen(true)} aria-label="القائمة" aria-expanded={open}>
          <Menu />
        </button>
        <strong>{title}</strong>
        {waiting.orders > 0 && (
          <Link href="/admin/orders?status=pending" className={s.dot} aria-label={`${waiting.orders} طلب بانتظار التأكيد`}>
            {waiting.orders}
          </Link>
        )}
      </div>
      {open && <button type="button" className={s.shade} onClick={() => setOpen(false)} aria-label="إغلاق القائمة" />}
      <aside className={`${s.side} ${open ? s.open : ""}`} onKeyDown={(e) => e.key === "Escape" && setOpen(false)}>
        <Brand />
        {MENU.map((g) => (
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
