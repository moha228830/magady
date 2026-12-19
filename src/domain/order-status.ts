/** Order life cycle, shared by the server (which enforces it) and the screens. */
export const STATUS_LABELS = {
  pending: "بانتظار التأكيد",
  confirmed: "تم التأكيد",
  shipped: "في الطريق",
  delivered: "تم التوصيل",
  cancelled: "ملغي",
  returned: "رجع للمتجر",
} as const;
export type OrderStatus = keyof typeof STATUS_LABELS;

export const NEXT_STATUS: Record<OrderStatus, OrderStatus[]> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["shipped", "cancelled"],
  shipped: ["delivered", "returned"],
  delivered: [],
  cancelled: [],
  returned: [],
};
export const isOrderStatus = (v: unknown): v is OrderStatus => typeof v === "string" && Object.hasOwn(STATUS_LABELS, v);

/** What the customer hands over: products, minus the discount, plus delivery. */
export const orderTotal = (o: { subtotal_fils: number; discount_fils: number; shipping_fils: number | null }) =>
  o.subtotal_fils - o.discount_fils + (o.shipping_fils ?? 0);
