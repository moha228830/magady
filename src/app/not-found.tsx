import { NotFoundText } from "@/components/store/NotFoundText";
import { StoreShell } from "@/components/store/StoreShell";
import { storeInfo } from "./_lib/store-info";

export default async function NotFound() {
  return (
    <StoreShell contacts={(await storeInfo()).contacts}>
      <NotFoundText />
    </StoreShell>
  );
}
