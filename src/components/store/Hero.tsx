import { getT } from "@/i18n/server";
import Image from "next/image";
import { Link } from "@/i18n/client";
import { ArrowStart } from "./icons";
import s from "./hero.module.css";

/** `off` is the biggest discount right now, or null when nothing is on sale. */
export async function Hero({ off }: { off: number | null }) {
  const t = await getT();
  return (
    <section className={s.hero}>
      <div className={`sv-container ${s.inner}`}>
        <div className={s.text}>
          <h1>
            {t("صحته أولاً.")}
            <br />
            {t("والباقي علينا.")}
          </h1>
          <p>{t("أدوية وأغذية وعناية للحيوانات، توصلك أينما كنت في الإمارات وتدفع عند الاستلام.")}</p>
          <div className={s.actions}>
            <Link href="/collections/all" className={s.shop}>
              {t("تسوّق الآن")}
              <ArrowStart />
            </Link>
            {off != null && (
              <Link href="/collections/discounts" className={s.deals}>
                {t("عروض حتى")} <bdi>{off}%</bdi>
              </Link>
            )}
          </div>
        </div>
        <div className={s.photo}>
          <Image
            src="/store/home/photo-1563460716037-460a3ad24ba9.jpg"
            alt={t("كلب وقطة مستلقيان جنباً إلى جنب")}
            fill
            priority
            sizes="(min-width: 1150px) 540px, (min-width: 768px) 44vw, 42vw"
          />
        </div>
      </div>
    </section>
  );
}
