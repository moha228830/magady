import Link from "next/link";
import s from "../admin.module.css";
import { latestOrder } from "@/server/admin-orders";
import { getDb } from "@/server/db";
import { logoutAction } from "../actions";
import { OrderWatch } from "../alerts";
import { requireAdmin } from "../session";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  const { latest, pending } = await latestOrder(await getDb());
  return (
    <>
      <header className={s.top}>
        <span className={s.brand}>لوحة تحكم شوبيفيت</span>
        <nav className={s.nav} aria-label="لوحة التحكم">
          <Link href="/admin">
            الطلبات
            <OrderWatch latest={latest} pending={pending} />
          </Link>
          <Link href="/admin/products">المنتجات</Link>
          <Link href="/admin/reviews">التقييمات</Link>
          <Link href="/admin/settings">الإعدادات</Link>
          <Link href="/" target="_blank">
            المتجر
          </Link>
        </nav>
        <form action={logoutAction} className={s.logout}>
          <button className={s.small}>خروج</button>
        </form>
      </header>
      <main className={s.main}>{children}</main>
    </>
  );
}
