// /read hardening (spec §9, Task 15): per-request nonce CSP — no unsafe-inline
// scripts, no frames, no forms — plus noindex and no-store. The CSP goes on
// the REQUEST headers too so Next stamps its own bootstrap scripts with the
// nonce (documented nonce-propagation pattern); reader layout reads x-nonce
// for theme.js.
//
// The page is strictly uncacheable: a per-request nonce can never share a CDN
// cache entry, because a cached HTML body carries a stale nonce under a fresh
// CSP header — which under 'strict-dynamic' blocks every script on the page.
// This replaces the plan's s-maxage=900 (review 2026-11-28).
//
// In development react-refresh evaluates strings, so 'unsafe-eval' is appended
// to script-src (strict-dynamic keeps the nonce anchor) — without it no client
// component hydrates under `next dev`. Production stays strict.
import { NextResponse, type NextRequest } from "next/server";

export function buildCsp(nonce: string): string {
  const devEval =
    process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : "";
  return [
    "default-src 'none'",
    // 'self' keeps same-origin images (logo, metadata icons) working on
    // http origins (dev) where the bare https: scheme does not match
    "img-src 'self' https: data:",
    "style-src 'self' 'unsafe-inline'",
    `script-src 'nonce-${nonce}' 'strict-dynamic'${devEval}`,
    "font-src 'self'",
    "frame-src 'none'",
    "frame-ancestors 'self'",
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
  res.headers.set("cache-control", "private, no-store");
  res.headers.set("referrer-policy", "no-referrer");
  res.headers.set(
    "strict-transport-security",
    "max-age=63072000; includeSubDomains; preload",
  );
  res.headers.set("x-content-type-options", "nosniff");
  return res;
}

export const config = {
  matcher: "/read",
};
