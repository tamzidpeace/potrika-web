// Reader root layout (route group): /read serves a strict nonce CSP set by
// src/middleware.ts — 'strict-dynamic' ignores host allowlists, so theme.js
// must carry the request's nonce. /read is dynamic regardless, so reading
// headers() here costs nothing.
import type { Metadata } from "next";
import { headers } from "next/headers";
import { Noto_Sans_Bengali, Noto_Serif_Bengali } from "next/font/google";
import "@/app/globals.css";

const serif = Noto_Serif_Bengali({
  subsets: ["bengali", "latin"],
  weight: ["700", "900"],
  variable: "--font-serif",
  display: "swap",
});

const sans = Noto_Sans_Bengali({
  subsets: ["bengali", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  icons: {
    icon: [
      { url: "/icons/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: "/icons/apple-touch-icon.png",
  },
};

export default async function ReaderLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    <html lang="bn" className={`${serif.variable} ${sans.variable}`}>
      <body>
        {/* pre-paint theme applier — nonce'd for the reader's strict CSP */}
        {/* eslint-disable-next-line @next/next/no-sync-scripts */}
        <script src="/theme.js" nonce={nonce} />
        {children}
      </body>
    </html>
  );
}
