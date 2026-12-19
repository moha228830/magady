import Link from "next/link";

export default function NotFound() {
  return (
    <p>
      الطلب ده مش موجود. <Link href="/admin">ارجع للطلبات</Link>
    </p>
  );
}
