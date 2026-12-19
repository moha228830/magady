import { getDb } from "@/server/db";
import { getShippingFils } from "@/server/orders";
import { pushPublicKey } from "@/server/push";
import { PushToggle } from "../../alerts";
import s from "../../admin.module.css";
import { ShippingForm } from "../../forms";
import { requireAdmin } from "../../session";

export default async function SettingsPage() {
  await requireAdmin();
  const db = await getDb();
  const [fils, publicKey] = await Promise.all([getShippingFils(db), pushPublicKey(db)]);
  return (
    <>
      <h1>الإعدادات</h1>
      <section className={s.card} style={{ maxWidth: 520 }}>
        <h2>رسوم الشحن</h2>
        <ShippingForm shipping={fils == null ? null : (fils / 100).toString()} />
      </section>
      <section className={s.card} style={{ maxWidth: 520 }}>
        <h2>تنبيه الطلبات الجديدة</h2>
        <p className={s.hint}>يوصلك إشعار على الجهاز حتى لو لوحة التحكم مقفولة. فعّله من كل جهاز عايز يوصله.</p>
        <PushToggle publicKey={publicKey} />
      </section>
    </>
  );
}
