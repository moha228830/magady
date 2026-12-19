import { validateDelivery, type Delivery } from "@/domain/order-input";
import { text } from "./form";

/** The fields of DeliveryFields.tsx, checked by the same rules as the store's checkout. */
export function readDelivery(form: FormData): Delivery | { error: string } {
  const d: Delivery = {
    name: text(form, "name"),
    phone: text(form, "phone"),
    emirate: text(form, "emirate"),
    address: text(form, "address"),
    notes: text(form, "notes"),
  };
  const problem = Object.values(validateDelivery(d))[0];
  return problem ? { error: `${problem}.` } : d;
}
