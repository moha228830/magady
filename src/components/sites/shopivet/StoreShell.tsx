import { CartDrawer } from "./CartDrawer";
import { Footer } from "./Footer";
import { Header } from "./Header";

export function StoreShell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Header />
      <main>{children}</main>
      <Footer />
      <CartDrawer />
    </>
  );
}

export function NotFoundText() {
  return (
    <div className="sv-container py-20 text-center">
      <h1 className="text-2xl font-bold">الصفحة غير موجودة</h1>
      <p className="mt-3">تأكد من الرابط، أو ابحث عن المنتج من أعلى الصفحة.</p>
    </div>
  );
}
