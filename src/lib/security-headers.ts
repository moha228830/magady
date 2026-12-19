/** The content policy and the other protective headers, used by next.config.ts and src/proxy.ts. */
const dev = process.env.NODE_ENV === "development";

/** `scripts`: what may run besides the site's own files. React needs eval in development only. */
export const contentPolicy = (scripts: string) =>
  [
    "default-src 'self'",
    `script-src 'self' ${scripts}${dev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src * data: blob:", // product descriptions show pictures from their makers' sites
    "font-src 'self'",
    "connect-src 'self'",
    "form-action 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "frame-ancestors 'none'",
  ].join("; ");

export const SECURITY_HEADERS = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), geolocation=(), payment=(), microphone=(self)" }, // voice search
  { key: "Strict-Transport-Security", value: "max-age=31536000" },
];
