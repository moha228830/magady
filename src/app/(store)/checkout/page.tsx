import type { Metadata } from "next";
import { Checkout } from "@/components/store/Checkout";
import { PageHeading } from "@/components/store/Listing";

export const metadata: Metadata = { title: "إتمام الطلب", robots: { index: false } };

export default function CheckoutPage() {
  return (
    <>
      <PageHeading title="إتمام الطلب" crumbs={[{ title: "عربة التسوق", href: "/cart" }, { title: "إتمام الطلب" }]} />
      <div className="sv-container">
        <Checkout />
      </div>
    </>
  );
}
