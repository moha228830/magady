import Link from "next/link";
import { CatalogImage } from "@/components/sites/shopivet/CatalogImage";
import { Sub } from "./kit";
import s from "./kit.module.css";

export const adminProductHref = (handle: string) => `/admin/products/${encodeURIComponent(handle)}`;

interface Item {
  title: string;
  image: string | null;
  sub?: React.ReactNode;
}
/** Picture, name and a second line. Without `href` the name is plain text. */
export function ItemName({ href, title, image, sub }: Item & { href?: string }) {
  return (
    <span className={s.item}>
      {image ? <CatalogImage src={image} size={44} /> : <span className={s.noImage} />}
      <span>
        {href ? <Link href={href}>{title}</Link> : title}
        {sub && <Sub>{sub}</Sub>}
      </span>
    </span>
  );
}

/** `plain` for accounts that may not open the product's page. */
export const ProductName = ({ handle, plain, title, image, sub }: Item & { handle: string; plain?: boolean }) => (
  <ItemName href={plain ? undefined : adminProductHref(handle)} title={title} image={image} sub={sub} />
);
