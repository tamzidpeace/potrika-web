"use client";

// Prev/next UI for the read page (user's v3 request): reading-progress bar,
// fixed side arrows on desktop, bottom cards on every screen, ←/→ keys.
// A hydrated client component under the /read nonce CSP — no inline scripts.
import { useEffect } from "react";
import Link from "next/link";
import { UI } from "@/lib/ui-strings";

export interface NavArticle {
  id: string;
  title: string;
  /** /read?src=…&u=… link for the neighbour article */
  href: string;
}

const nextShort = UI.bn.nextLabel.split(" — ")[0];

export function ReadProgress() {
  useEffect(() => {
    const bar = document.querySelector<HTMLElement>(".progress");
    if (!bar) return;
    const onScroll = () => {
      const h = document.documentElement;
      const max = h.scrollHeight - h.clientHeight;
      bar.style.width = `${max > 0 ? (h.scrollTop / max) * 100 : 0}%`;
    };
    onScroll();
    addEventListener("scroll", onScroll, { passive: true });
    return () => removeEventListener("scroll", onScroll);
  }, []);
  return <div className="progress" aria-hidden="true" />;
}

const Chevron = ({ dir }: { dir: "left" | "right" }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {dir === "left" ? <path d="M15 18l-6-6 6-6" /> : <path d="M9 6l6 6-6 6" />}
  </svg>
);

export function ReaderNav({
  prev,
  next,
}: {
  prev: NavArticle | null;
  next: NavArticle | null;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
      if (e.key === "ArrowLeft" && prev) location.href = prev.href;
      if (e.key === "ArrowRight" && next) location.href = next.href;
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [prev, next]);

  return (
    <>
      {prev && (
        <Link
          className="pn prev"
          href={prev.href}
          data-reader-nav="prev"
          aria-label={UI.bn.prevLabel}
        >
          <Chevron dir="left" />
        </Link>
      )}
      {next && (
        <Link
          className="pn next"
          href={next.href}
          data-reader-nav="next"
          aria-label={nextShort}
        >
          <Chevron dir="right" />
        </Link>
      )}
      <nav className="pn-cards" aria-label={nextShort}>
        {prev && (
          <Link className="pn-card prev" href={prev.href} data-reader-nav="prev-card">
            <span className="arrow" aria-hidden="true">←</span>
            <span>
              <span className="lab">{UI.bn.prevLabel}</span>
              <span className="ttl">{prev.title}</span>
            </span>
          </Link>
        )}
        {next && (
          <Link className="pn-card next" href={next.href} data-reader-nav="next-card">
            <span>
              <span className="lab">{nextShort}</span>
              <span className="ttl">{next.title}</span>
            </span>
            <span className="arrow" aria-hidden="true">→</span>
          </Link>
        )}
      </nav>
    </>
  );
}
