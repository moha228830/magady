import { plainFils } from "@/domain/numbers";
import { getShippingFils } from "@/server/orders";
import { requireAdmin } from "../../_lib/session";
import { ActionForm, Check, Field } from "../../_ui/form";
import { Card, Columns, Facts, LinkButton, PageHeader } from "../../_ui/kit";
import { shippingAction } from "./actions";

export const metadata = { title: "الإعدادات" };

export default async function SettingsPage() {
  const { db } = await requireAdmin("settings");
  const fils = await getShippingFils(db);
  return (
    <>
      <PageHeader title="الإعدادات" />
      <Columns>
        <Card title="رسوم الشحن">
          <ActionForm action={shippingAction} submit="حفظ">
            <Check type="radio" name="mode" value="later" on={fils == null} label="تُحدَّد مع العميل عند تأكيد كل طلب" />
            <Check type="radio" name="mode" value="fixed" on={fils != null} label="مبلغ ثابت لكل الإمارات" />
            <Field label="المبلغ الثابت (درهم)">
              <input name="shipping" inputMode="decimal" dir="ltr" defaultValue={plainFils(fils)} placeholder="25" />
            </Field>
          </ActionForm>
        </Card>
        <Card title="إعدادات أخرى">
          <Facts
            rows={[
              ["كلمة المرور والتنبيهات والأجهزة", <LinkButton key="account" href="/admin/account">حسابي</LinkButton>],
              ["الثيم وبيانات التواصل والسوشيال", <LinkButton key="brand" href="/admin/brand">الهوية والتواصل</LinkButton>],
              ["السياسات والأسئلة الشائعة", <LinkButton key="texts" href="/admin/texts">نصوص الصفحات</LinkButton>],
            ]}
          />
        </Card>
      </Columns>
    </>
  );
}
