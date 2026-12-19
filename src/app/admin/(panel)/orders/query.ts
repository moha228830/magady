import { EMIRATES } from "@/domain/order-input";
import { isOrderStatus } from "@/domain/order-status";
import { parseDay } from "@/domain/periods";
import type { OrderFilter } from "@/server/admin-orders";

/** Reads the filters of the orders page from its address; the sheet export uses the same ones. */
export function readOrderFilter(get: (name: string) => string): OrderFilter {
  const status = get("status");
  const emirate = get("emirate");
  return {
    status: isOrderStatus(status) ? status : undefined,
    search: get("q").slice(0, 100),
    emirate: EMIRATES.includes(emirate) ? emirate : undefined,
    due: get("due") === "1",
    from: parseDay(get("from")),
    to: parseDay(get("to")),
  };
}
export const orderQuery = (f: OrderFilter) => ({
  status: f.status, q: f.search, emirate: f.emirate, due: f.due ? 1 : undefined, from: f.from, to: f.to,
});
