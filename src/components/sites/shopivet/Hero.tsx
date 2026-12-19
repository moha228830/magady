import Link from "next/link";
import { ArrowStart } from "./icons";
import s from "./hero.module.css";

/** Christmas sale hero — markup and drawing ported from the source's `shopivet_hero` section. `off` is the biggest discount right now. */
export function Hero({ off }: { off: number }) {
  return (
    <Link className={s.svx} href="/collections/discounts" dir="rtl">
      <div className={s.stage}>
        <span className={s.snow} aria-hidden="true" />
        <span className={s.ground} aria-hidden="true" />
        <span className={s.art} aria-hidden="true">
          <svg viewBox="0 0 720 480" preserveAspectRatio="xMidYMax meet" xmlns="http://www.w3.org/2000/svg">
            <g>
              <rect x="388" y="395" width="34" height="50" fill="#7A4A21" />
              <polygon points="405,95 300,250 510,250" fill="#14965A" />
              <polygon points="405,165 275,330 535,330" fill="#118A51" />
              <polygon points="405,240 250,410 560,410" fill="#0E7D49" />
              <path d="M330 222 Q405 250 478 214" stroke="#FFD15C" strokeWidth="5" fill="none" />
              <path d="M305 305 Q405 340 508 292" stroke="#FFD15C" strokeWidth="5" fill="none" />
              <path d="M282 385 Q405 425 532 372" stroke="#FFD15C" strokeWidth="5" fill="none" />
              <circle cx="362" cy="236" r="10" fill="#E01B1B" />
              <circle cx="452" cy="226" r="10" fill="#fff" />
              <circle cx="340" cy="318" r="11" fill="#FFD15C" />
              <circle cx="420" cy="322" r="11" fill="#E01B1B" />
              <circle cx="488" cy="303" r="11" fill="#fff" />
              <circle cx="318" cy="398" r="12" fill="#fff" />
              <circle cx="392" cy="408" r="12" fill="#FFD15C" />
              <circle cx="470" cy="398" r="12" fill="#E01B1B" />
              <polygon
                points="405,58 415,86 445,86 421,103 430,131 405,114 380,131 389,103 365,86 395,86"
                fill="#FFD15C"
              />
            </g>
            <g>
              <rect x="520" y="372" width="110" height="90" rx="6" fill="#E01B1B" />
              <rect x="566" y="372" width="18" height="90" fill="#FFD15C" />
              <rect x="512" y="358" width="126" height="26" rx="5" fill="#C81515" />
              <rect x="566" y="358" width="18" height="26" fill="#F2BE3C" />
              <path d="M575 358 C548 322 528 346 575 358 C602 322 622 346 575 358Z" fill="#FFD15C" />
              <rect x="150" y="392" width="92" height="74" rx="6" fill="#fff" />
              <rect x="188" y="392" width="16" height="74" fill="#E01B1B" />
              <rect x="143" y="380" width="106" height="22" rx="5" fill="#EDEDED" />
              <rect x="188" y="380" width="16" height="22" fill="#C81515" />
              <path d="M196 380 C174 350 156 370 196 380 C218 350 236 370 196 380Z" fill="#E01B1B" />
              <rect x="630" y="415" width="70" height="55" rx="5" fill="#FFD15C" />
              <rect x="658" y="415" width="14" height="55" fill="#0E7D49" />
            </g>
            <g fill="#fff" opacity=".9">
              <path d="M80 120 l0 36 M62 138 l36 0 M67 125 l26 26 M93 125 l-26 26" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
              <path d="M640 80 l0 28 M626 94 l28 0 M630 84 l20 20 M650 84 l-20 20" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
              <path d="M600 240 l0 22 M589 251 l22 0" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
            </g>
          </svg>
        </span>
        <span className={s.badge} aria-hidden="true">
          <s>حتى</s>
          <b>{off}%</b>
          <i>خصم</i>
        </span>
        <div className={s.txt}>
          <span className={s.pill}>
            <i aria-hidden="true" />
            عروض أعياد الكريسماس
          </span>
          <h2 className={s.h}>خصومات وعروض تصل إلى {off}%</h2>
          <p className={s.sub}>
            احتفل بموسم الأعياد مع شوبيفيت — تخفيضات على أدوية ومستلزمات وأطعمة الحيوانات لفترة محدودة.
          </p>
          <span className={s.row}>
            <span className={s.cta}>
              تسوّق العروض
              <ArrowStart />
            </span>
          </span>
        </div>
        <span className={`${s.cta} ${s.ctaM}`} aria-hidden="true">
          تسوّق العروض
          <ArrowStart />
        </span>
      </div>
    </Link>
  );
}
