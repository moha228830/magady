import { NextResponse, type NextRequest } from "next/server";
import { contentPolicy } from "./lib/security-headers";

/**
 * The dashboard runs only scripts that carry this request's nonce. Store pages are prepared at build time and cannot carry
 * one; next.config.ts gives them their policy. Signing in is checked by every page and action, not here.
 */
export function proxy(request: NextRequest) {
  const policy = contentPolicy(`'nonce-${Buffer.from(crypto.randomUUID()).toString("base64")}'`);
  const headers = new Headers(request.headers);
  headers.set("Content-Security-Policy", policy);
  const response = NextResponse.next({ request: { headers } });
  response.headers.set("Content-Security-Policy", policy);
  response.headers.set("Cache-Control", "no-store");
  return response;
}

export const config = { matcher: ["/admin", "/admin/((?!sw\\.js|manifest\\.webmanifest).*)"] };
