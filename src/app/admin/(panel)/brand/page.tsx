import { LINK_KEYS, LINKS } from "@/domain/contacts";
import { THEME_IDS, THEMES } from "@/domain/themes";
import { getStoreInfo } from "@/server/store-info";
import { requireAdmin } from "../../_lib/session";
import { ActionForm, Field, FieldGrid } from "../../_ui/form";
import { Card, Hint, PageHeader, Stack } from "../../_ui/kit";
import { contactsAction, themeAction } from "./actions";
import s from "./brand.module.css";

export const metadata = { title: "الهوية والتواصل" };

export default async function BrandPage() {
  const { db } = await requireAdmin("settings");
  const { theme, contacts: c } = await getStoreInfo(db);
  return (
    <>
      <PageHeader title="الهوية والتواصل" sub="شكل المتجر، وكيف يصل إليك العميل" />
      <Stack>
        <Card title="ثيم المتجر">
          <ActionForm action={themeAction} submit="تطبيق الثيم">
            <div className={s.themes}>
              {THEME_IDS.map((id) => (
                <label key={id} className={s.theme}>
                  {/* painted with the theme's own values */}
                  <span className={s.colors} data-theme={id} aria-hidden="true">
                    <i className={s.band} />
                    <i className={s.base} />
                    <i className={s.accent} />
                  </span>
                  <span className={s.name}>
                    <input type="radio" name="theme" value={id} defaultChecked={id === theme} />
                    <span>
                      {THEMES[id].label}
                      <small>{THEMES[id].about}</small>
                    </span>
                  </span>
                </label>
              ))}
            </div>
          </ActionForm>
        </Card>
        <ActionForm action={contactsAction} submit="حفظ بيانات التواصل">
          <Card title="بيانات التواصل">
            <FieldGrid>
              <Field label="الهاتف">
                <input name="phone" type="tel" dir="ltr" defaultValue={c.phone} placeholder="0501234567" />
              </Field>
              <Field label="واتساب">
                <input name="whatsapp" type="tel" dir="ltr" defaultValue={c.whatsapp} placeholder="0501234567" />
              </Field>
              <Field label="البريد الإلكتروني">
                <input name="email" type="email" dir="ltr" defaultValue={c.email} placeholder="name@example.com" />
              </Field>
              <Field label="العنوان">
                <input name="address" defaultValue={c.address} placeholder="المدينة والشارع" maxLength={200} />
              </Field>
              <Field label="ساعات العمل">
                <input name="hours" defaultValue={c.hours} placeholder="يومياً من 9 ص إلى 9 م" maxLength={100} />
              </Field>
              <Field label="الرخصة والرقم الضريبي" hint="سطر صغير في آخر كل صفحة">
                <input name="legal" defaultValue={c.legal} maxLength={300} />
              </Field>
            </FieldGrid>
          </Card>
          <Card title="التواصل الاجتماعي والتطبيقات">
            <FieldGrid>
              {LINK_KEYS.map((k) => (
                <Field key={k} label={LINKS[k].label}>
                  <input name={k} dir="ltr" inputMode="url" defaultValue={c[k]} placeholder={`https://${LINKS[k].hosts[0]}/`} />
                </Field>
              ))}
            </FieldGrid>
          </Card>
          <Hint>الخانة الفارغة لا يظهر زرها في أي مكان بالمتجر.</Hint>
        </ActionForm>
      </Stack>
    </>
  );
}
