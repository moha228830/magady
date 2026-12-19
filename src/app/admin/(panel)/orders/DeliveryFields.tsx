import { EMIRATES, type Delivery } from "@/domain/order-input";
import { Field } from "../../_ui/form";

/** Where an order goes; read back by _lib/delivery.ts. */
export function DeliveryFields({ value }: { value?: Delivery }) {
  return (
    <>
      <Field label="اسم العميل">
        <input name="name" defaultValue={value?.name} maxLength={100} autoComplete="off" required />
      </Field>
      <Field label="الجوال">
        <input name="phone" type="tel" dir="ltr" defaultValue={value?.phone} placeholder="0501234567" autoComplete="off" required />
      </Field>
      <Field label="الإمارة">
        <select name="emirate" defaultValue={value?.emirate ?? ""} required>
          <option value="" disabled>
            اختر
          </option>
          {EMIRATES.map((e) => (
            <option key={e}>{e}</option>
          ))}
        </select>
      </Field>
      <Field label="العنوان">
        <textarea name="address" rows={2} defaultValue={value?.address} maxLength={300} required />
      </Field>
      <Field label="ملاحظات العميل (اختياري)">
        <textarea name="notes" rows={2} defaultValue={value?.notes} maxLength={500} />
      </Field>
    </>
  );
}
