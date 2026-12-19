import Image from "next/image";
import Link from "next/link";
import { ArrowStart } from "./icons";
import s from "./hero.module.css";

/** `off` is the biggest discount right now, or null when nothing is on sale. */
export function Hero({ off }: { off: number | null }) {
  return (
    <section className={s.hero}>
      <div className={`sv-container ${s.inner}`}>
        <div className={s.text}>
          <h1>
            صحته أولاً.
            <br />
            والباقي علينا.
          </h1>
          <p>أدوية وأغذية وعناية للحيوانات، توصلك أينما كنت في الإمارات وتدفع عند الاستلام.</p>
          <div className={s.actions}>
            <Link href="/collections/all" className={s.shop}>
              تسوّق الآن
              <ArrowStart />
            </Link>
            {off != null && (
              <Link href="/collections/discounts" className={s.deals}>
                عروض حتى <bdi>{off}%</bdi>
              </Link>
            )}
          </div>
        </div>
        <div className={s.photo}>
          <Image
            src="/store/home/photo-1563460716037-460a3ad24ba9.jpg"
            alt="كلب وقطة مستلقيان جنباً إلى جنب"
            fill
            priority
            sizes="(min-width: 1150px) 540px, (min-width: 768px) 44vw, 42vw"
          />
        </div>
      </div>
    </section>
  );
}
