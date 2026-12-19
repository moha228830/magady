import { getT } from "@/i18n/server";
import type { Metadata } from "next";
import { Checkout } from "@/components/store/Checkout";
import { PageHeading } from "@/components/store/Listing";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT())("إتمام الطلب"), robots: { index: false } };
}

export default async function CheckoutPage() {
  const t = await getT();
  return (
    <>
      <PageHeading title={t("إتمام الطلب")} crumbs={[{ title: t("عربة التسوق"), href: "/cart" }, { title: t("إتمام الطلب") }]} />
      <div className="sv-container">
        <Checkout />
      </div>
    </>
  );
}
