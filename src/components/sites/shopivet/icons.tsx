import type { SVGProps } from "react";

type P = SVGProps<SVGSVGElement>;
const stroke = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

/** WhatsApp glyph, copied from the source's custom sections. */
export const WhatsAppIcon = (p: P) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...p}>
    <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.5l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.8 11.9 11.9 0 0 0 4.6 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.2 2.2 2.2 0 0 0 .1-1.2c0-.1-.2-.2-.5-.3z" />
  </svg>
);
export const SearchIcon = (p: P) => (
  <svg {...stroke} {...p}>
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.5-3.5" />
  </svg>
);
export const CameraIcon = (p: P) => (
  <svg {...stroke} {...p}>
    <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
    <circle cx="12" cy="13" r="3.5" />
  </svg>
);
export const MicIcon = (p: P) => (
  <svg {...stroke} {...p}>
    <rect x="9" y="3" width="6" height="11" rx="3" />
    <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
  </svg>
);
export const HeartIcon = (p: P) => (
  <svg {...stroke} {...p}>
    <path d="M12 20s-7-4.4-9.2-9A5 5 0 0 1 12 6a5 5 0 0 1 9.2 5c-2.2 4.6-9.2 9-9.2 9z" />
  </svg>
);
export const CartIcon = (p: P) => (
  <svg {...stroke} {...p}>
    <circle cx="9" cy="20" r="1.4" />
    <circle cx="18" cy="20" r="1.4" />
    <path d="M2 3h3l2.6 12.2a1 1 0 0 0 1 .8h9.7a1 1 0 0 0 1-.8L21 7H6" />
  </svg>
);
export const UserIcon = (p: P) => (
  <svg {...stroke} {...p}>
    <circle cx="12" cy="8" r="4" />
    <path d="M4 21a8 8 0 0 1 16 0" />
  </svg>
);
export const HomeIcon = (p: P) => (
  <svg {...stroke} {...p}>
    <path d="M3 11 12 4l9 7" />
    <path d="M5 10v10h5v-6h4v6h5V10" />
  </svg>
);
export const EyeIcon = (p: P) => (
  <svg {...stroke} {...p}>
    <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);
export const MailIcon = (p: P) => (
  <svg {...stroke} {...p}>
    <rect x="3" y="5" width="18" height="14" rx="2" />
    <path d="m3 7 9 6 9-6" />
  </svg>
);
export const PhoneIcon = (p: P) => (
  <svg {...stroke} {...p}>
    <path d="M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2z" />
  </svg>
);
export const MenuIcon = (p: P) => (
  <svg {...stroke} {...p}>
    <path d="M4 7h16M4 12h16M4 17h16" />
  </svg>
);
export const CloseIcon = (p: P) => (
  <svg {...stroke} {...p}>
    <path d="M6 6l12 12M18 6 6 18" />
  </svg>
);
export const ChevronDown = (p: P) => (
  <svg {...stroke} {...p}>
    <path d="m6 9 6 6 6-6" />
  </svg>
);
/** Points to the reading direction's "back" side (left in RTL). */
export const ChevronStart = (p: P) => (
  <svg {...stroke} {...p}>
    <path d="m15 6-6 6 6 6" />
  </svg>
);
export const ArrowStart = (p: P) => (
  <svg {...stroke} strokeWidth={2.6} {...p}>
    <path d="M19 12H5" />
    <path d="M11 18l-6-6 6-6" />
  </svg>
);
export const FireIcon = (p: P) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...p}>
    <path d="M12 2s5 4.5 5 10a5 5 0 0 1-10 0c0-2 1-3.5 1-3.5S9 11 10.5 11C10.5 7 12 2 12 2zm0 20a7 7 0 0 0 7-7c0-1-.2-2-.5-2.8C17.6 15 15.5 17 12 17s-5.6-2-6.5-4.8A7 7 0 0 0 12 22z" />
  </svg>
);
export const StarIcon = (p: P) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...p}>
    <path d="m12 2.5 2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z" />
  </svg>
);

export const Stars = ({ rating, className }: { rating: number; className?: string }) => (
  <span className={className} aria-hidden="true">
    {[1, 2, 3, 4, 5].map((n) => (
      <StarIcon key={n} opacity={n <= Math.round(rating) ? 1 : 0.25} />
    ))}
  </span>
);

export const SocialIcon = ({ name, ...p }: P & { name: string }) => {
  const n = name.toLowerCase();
  if (n.includes("facebook"))
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...p}>
        <path d="M14 8V6.5c0-.8.5-1 1-1h2V2h-3c-3 0-4 2-4 4.3V8H8v3.5h2V22h4V11.5h3l.5-3.5z" />
      </svg>
    );
  if (n.includes("twitter") || n === "x")
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...p}>
        <path d="M17.8 3h3.1l-6.8 7.8L22 21h-6.3l-4.9-6.4L5.2 21H2.1l7.3-8.3L1.8 3h6.4l4.4 5.9zm-1.1 16.2h1.7L7.3 4.7H5.5z" />
      </svg>
    );
  if (n.includes("instagram"))
    return (
      <svg {...stroke} {...p}>
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.5" cy="6.5" r="0.8" fill="currentColor" />
      </svg>
    );
  if (n.includes("youtube"))
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...p}>
        <path d="M22 8.2a3 3 0 0 0-2.1-2.1C18 5.6 12 5.6 12 5.6s-6 0-7.9.5A3 3 0 0 0 2 8.2 31 31 0 0 0 1.6 12 31 31 0 0 0 2 15.8a3 3 0 0 0 2.1 2.1c1.9.5 7.9.5 7.9.5s6 0 7.9-.5a3 3 0 0 0 2.1-2.1 31 31 0 0 0 .4-3.8 31 31 0 0 0-.4-3.8zM10 15V9l5.2 3z" />
      </svg>
    );
  if (n.includes("tiktok"))
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...p}>
        <path d="M16.6 2h-3.4v13.4a2.9 2.9 0 1 1-2.9-2.9c.3 0 .6 0 .9.1V9.1a6.3 6.3 0 1 0 5.4 6.3V8.6a8 8 0 0 0 4.8 1.6V6.8a4.8 4.8 0 0 1-4.8-4.8z" />
      </svg>
    );
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...p}>
      <path d="M12 2c3 0 5.4 2.3 5.4 5.6v2.6c.5.2 1.3.1 1.9-.2.4-.2.9.3.6.8-.4.6-1.6.9-2.3 1.2.4 1.6 2 3.4 4 3.9.3.1.4.5.1.7-.7.4-1.8.5-2.4.7-.2.5-.1 1.2-.8 1.2-.8 0-1.8-.4-3.2.4-1 .6-2 1.6-3.3 1.6s-2.3-1-3.3-1.6c-1.4-.8-2.4-.4-3.2-.4-.7 0-.6-.7-.8-1.2-.6-.2-1.7-.3-2.4-.7-.3-.2-.2-.6.1-.7 2-.5 3.6-2.3 4-3.9-.7-.3-1.9-.6-2.3-1.2-.3-.5.2-1 .6-.8.6.3 1.4.4 1.9.2V7.6C6.6 4.3 9 2 12 2z" />
    </svg>
  );
};
