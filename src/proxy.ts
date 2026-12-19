import { NextResponse, type NextRequest } from "next/server";
import { DEFAULT_LOCALE, localeHref, plainPath } from "./domain/locale";
import { contentPolicy } from "./lib/security-headers";

/**
 * Store addresses: Arabic is served at the plain address (rewritten to /ar), English under /en.
 *
 * The dashboard runs only scripts that carry this request's nonce. Store pages are prepared at build time and cannot carry
 * one; next.config.ts gives them their policy. Signing in is checked by every page and action, not here.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  return pathname === "/admin" || pathname.startsWith("/admin/") ? dashboard(request) : store(request);
}

function store(request: NextRequest) {
  const url = request.nextUrl.clone();
  const [, first] = url.pathname.split("/");
  const plain = plainPath(url.pathname);

  if (first === DEFAULT_LOCALE) {
    url.pathname = plain;
    return NextResponse.redirect(url, 308);
  }
  let response: NextResponse;
  if (first === "en") response = NextResponse.next();
  else {
    url.pathname = `/${DEFAULT_LOCALE}${plain === "/" ? "" : plain}`;
    response = NextResponse.rewrite(url);
  }
  // tells search engines that both addresses are one page
  const base = process.env.SITE_URL;
  if (base) {
    const link = (locale: "ar" | "en", hreflang: string) => `<${new URL(localeHref(locale, plain), base)}>; rel="alternate"; hreflang="${hreflang}"`;
    response.headers.set("Link", [link("ar", "ar"), link("en", "en"), link("ar", "x-default")].join(", "));
  }
  return response;
}

function dashboard(request: NextRequest) {
  const policy = contentPolicy(`'nonce-${Buffer.from(crypto.randomUUID()).toString("base64")}'`);
  const headers = new Headers(request.headers);
  headers.set("Content-Security-Policy", policy);
  const response = NextResponse.next({ request: { headers } });
  response.headers.set("Content-Security-Policy", policy);
  response.headers.set("Cache-Control", "no-store");
  return response;
}

// everything but the build's files, the API, stored pictures and the files in public/ and app/
export const config = {
  matcher: [
    "/",
    "/((?!_next/|api/|media/|store/|seo/|sites/|images/|videos/|admin/sw\\.js|admin/manifest\\.webmanifest|admin/icon|favicon\\.ico|icon\\.svg|apple-icon|opengraph-image).*)",
  ],
};
