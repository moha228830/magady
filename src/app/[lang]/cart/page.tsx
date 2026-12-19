import { getT } from "@/i18n/server";
import type { Metadata } from "next";
import { CartView } from "@/components/store/CartView";
import { PageHeading } from "@/components/store/Listing";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT())("عربة التسوق"), robots: { index: false } };
}

export default async function CartPage() {
  const t = await getT();
  return (
    <>
      <PageHeading title={t("عربة التسوق")} crumbs={[{ title: t("عربة التسوق") }]} />
      <div className="sv-container">
        <CartView />
      </div>
    </>
  );
}
