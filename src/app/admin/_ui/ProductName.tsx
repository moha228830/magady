import Link from "next/link";
import { CatalogImage } from "@/components/sites/shopivet/CatalogImage";
import { Sub } from "./kit";
import s from "./kit.module.css";

export const adminProductHref = (handle: string) => `/admin/products/${encodeURIComponent(handle)}`;

export function ProductName({ handle, title, image, sub }: { handle: string; title: string; image: string | null; sub?: React.ReactNode }) {
  return (
    <span className={s.item}>
      {image ? <CatalogImage src={image} size={44} /> : <span className={s.noImage} />}
      <span>
        <Link href={adminProductHref(handle)}>{title}</Link>
        {sub && <Sub>{sub}</Sub>}
      </span>
    </span>
  );
}
