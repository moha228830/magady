import { notFound } from "next/navigation";

/** Any other address shows the store's own "not found" page. */
export default function Missing() {
  notFound();
}
