import type { NextConfig } from "next";

// Per-route CSP (spec §14): static pages allow inline bootstrap scripts because
// Next.js needs them; they render only our own markup. /read sets its own
// strict nonce-based policy inside its route handler, so it is excluded here.
// In development react-refresh evaluates strings, so 'unsafe-eval' must be
// allowed or no client component hydrates under `next dev` (theme switch and
// every other interactive piece is dead). Production stays strict; the CSP is
// built per-call so tests can flip NODE_ENV.
function staticCsp(): string {
  const devEval = process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : "";
  return [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${devEval} https://my-analytics.curious-arafat.workers.dev`,
    "style-src 'self' 'unsafe-inline'",
    "img-src * data: blob:",
    "font-src 'self'",
    "connect-src 'self' https://my-analytics.curious-arafat.workers.dev",
    "frame-ancestors 'self'",
    "object-src 'none'",
    "base-uri 'self'",
  ].join("; ");
}

const nextConfig: NextConfig = {
  async headers() {
    const securityHeaders = [
      { key: "Content-Security-Policy", value: staticCsp() },
      {
        key: "Strict-Transport-Security",
        value: "max-age=63072000; includeSubDomains; preload",
      },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "X-Content-Type-Options", value: "nosniff" },
    ];
    return [
      {
        // every route except /read (the reader issues its own headers)
        source: "/((?!read).*)",
        headers: securityHeaders,
      },
    ];
  },
  // /read reads the snapshot data from disk at request time (decided [B]);
  // bundle the files into the serverless function so the fs reads survive on
  // Vercel. They exist at build time because `npm run build` runs the
  // snapshot pull first.
  outputFileTracingIncludes: {
    "/read": ["./public/data/**/*.json"],
  },
};

export default nextConfig;
