import { StoreShell } from "@/components/store/StoreShell";
import { storeInfo } from "../_lib/store-info";

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  return <StoreShell contacts={(await storeInfo()).contacts}>{children}</StoreShell>;
}
