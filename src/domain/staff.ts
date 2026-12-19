/** Who may do what in the dashboard. Every page, action and export names the area it belongs to. */
export type Area = "orders" | "customers" | "catalog" | "marketing" | "reports" | "activity" | "settings" | "staff" | "account";

interface RoleRule {
  label: string;
  about: string;
  areas: readonly Area[];
  /** First page after signing in. */
  home: string;
}
const MANAGER: readonly Area[] = ["orders", "customers", "catalog", "marketing", "reports", "activity", "settings", "account"];
export type Role = "owner" | "manager" | "orders" | "catalog";
export const ROLES: Record<Role, RoleRule> = {
  owner: { label: "المالك", about: "كل شيء", areas: [...MANAGER, "staff"], home: "/admin" },
  manager: { label: "مدير", about: "كل شيء ما عدا حسابات الموظفين", areas: MANAGER, home: "/admin" },
  orders: { label: "موظف طلبات", about: "الطلبات والعملاء فقط", areas: ["orders", "customers", "account"], home: "/admin/orders" },
  catalog: { label: "موظف منتجات", about: "المنتجات والأقسام والتقييمات فقط", areas: ["catalog", "account"], home: "/admin/products" },
};
/** Roles that can be given to staff: there is one owner. */
export type StaffRole = Exclude<Role, "owner">;
export const STAFF_ROLES: StaffRole[] = ["manager", "orders", "catalog"];
export const isStaffRole = (v: unknown): v is StaffRole => STAFF_ROLES.includes(v as StaffRole);
export const mayUse = (role: Role, area: Area) => ROLES[role].areas.includes(area);

export const MIN_PASSWORD = 12;
export const isEmail = (s: string) => s.length <= 200 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
