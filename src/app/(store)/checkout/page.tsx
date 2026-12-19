import type { Metadata } from "next";
import { Checkout } from "@/components/sites/shopivet/Checkout";
import { PageHeading } from "@/components/sites/shopivet/Listing";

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
