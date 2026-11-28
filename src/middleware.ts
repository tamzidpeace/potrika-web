// /read hardening (spec §9, Task 15): per-request nonce CSP — no unsafe-inline,
// no frames, no forms — plus noindex and edge-caching headers. The CSP goes on
// the REQUEST headers too so Next stamps its own bootstrap scripts with the
// nonce (documented nonce-propagation pattern); reader layout reads x-nonce
// for theme.js.
import { NextResponse, type NextRequest } from "next/server";

export function buildCsp(nonce: string): string {
  return [
    "default-src 'none'",
    "img-src https: data:",
    "style-src 'self'",
    `script-src 'nonce-${nonce}' 'strict-dynamic'`,
    "frame-src 'none'",
    "form-action 'none'",
    "base-uri 'none'",
    "object-src 'none'",
  ].join("; ");
}

export function middleware(request: NextRequest): NextResponse {
  const nonce = crypto.randomUUID().replace(/-/g, "");
  const csp = buildCsp(nonce);

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("content-security-policy", csp);
  requestHeaders.set("x-nonce", nonce);

  const res = NextResponse.next({ request: { headers: requestHeaders } });
  res.headers.set("content-security-policy", csp);
  res.headers.set("x-robots-tag", "noindex");
  res.headers.set(
    "cache-control",
    "public, s-maxage=900, stale-while-revalidate=1800",
  );
  res.headers.set("referrer-policy", "no-referrer");
  return res;
}

export const config = {
  matcher: "/read",
};
