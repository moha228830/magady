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
    <div className="sv-container" style={{ padding: "80px 15px", textAlign: "center" }}>
      <h1 style={{ fontSize: 24, fontWeight: 700 }}>الصفحة غير موجودة</h1>
      <p style={{ marginTop: 12 }}>تأكد من الرابط، أو ابحث عن المنتج من أعلى الصفحة.</p>
    </div>
  );
}
