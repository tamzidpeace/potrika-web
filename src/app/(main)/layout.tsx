import type { Metadata } from "next";
import { Noto_Sans_Bengali, Noto_Serif_Bengali } from "next/font/google";
import "../globals.css";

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
  title: {
    default: "পত্রিকা — আজকের সব খবর, এক পাতায়",
    template: "%s — পত্রিকা",
  },
  description: "৫০-র বেশি পত্রিকার খবর, বিজ্ঞাপন ছাড়া পড়ার নিশ্চয়তা",
  icons: {
    icon: [
      { url: "/icons/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: "/icons/apple-touch-icon.png",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="bn" className={`${serif.variable} ${sans.variable}`}>
      <body>
        {/* pre-paint theme applier — external file per spec §14; synchronous on
            purpose: it must run before first paint to avoid a theme flash */}
        {/* eslint-disable-next-line @next/next/no-sync-scripts */}
        <script src="/theme.js" />
        {children}
        <script
          defer
          src="https://my-analytics.curious-arafat.workers.dev/tracker.js"
          data-site="potrika"
          data-spa="true"
        />
      </body>
    </html>
  );
}
