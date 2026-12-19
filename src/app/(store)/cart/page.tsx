import type { Metadata } from "next";
import { CartView } from "@/components/sites/shopivet/CartView";
import { PageHeading } from "@/components/sites/shopivet/Listing";

export const metadata: Metadata = { title: "عربة التسوق", robots: { index: false } };

export default function CartPage() {
  return (
    <>
      <PageHeading title="عربة التسوق" crumbs={[{ title: "عربة التسوق" }]} />
      <div className="sv-container">
        <CartView />
      </div>
    </>
  );
}
