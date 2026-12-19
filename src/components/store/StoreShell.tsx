import { getT } from "@/i18n/server";
import type { Contacts } from "@/domain/contacts";
import { CartDrawer } from "./CartDrawer";
import { Footer } from "./Footer";
import { Header } from "./Header";
import s from "./shell.module.css";

export async function StoreShell({ contacts, children }: { contacts: Contacts; children: React.ReactNode }) {
  const t = await getT();
  return (
    <>
      <a href="#content" className={s.skip}>
        {t("انتقل إلى المحتوى")}
      </a>
      <Header contacts={contacts} />
      <main id="content" className={s.main}>
        {children}
      </main>
      <Footer contacts={contacts} />
      <CartDrawer />
    </>
  );
}
