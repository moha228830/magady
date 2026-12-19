import type { Contacts } from "@/domain/contacts";
import { CartDrawer } from "./CartDrawer";
import { Footer } from "./Footer";
import { Header } from "./Header";
import s from "./shell.module.css";

export function StoreShell({ contacts, children }: { contacts: Contacts; children: React.ReactNode }) {
  return (
    <>
      <a href="#content" className={s.skip}>
        انتقل إلى المحتوى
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
