"use client";

// Sticky section nav (user round 2026-11-28): rendered on every (main) page.
// On the home page the items anchor into the section ids; everywhere else
// they point back into /. A sentinel + IntersectionObserver flips .stuck when
// the bar docks to the top — the dock plays a short slide-down animation
// (disabled under prefers-reduced-motion).
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { UI } from "@/lib/ui-strings";

const ITEMS: { id: string; label: string }[] = [
  { id: "lead", label: UI.bn.navLead },
  { id: "fav", label: UI.bn.navFav },
  { id: "latest", label: UI.bn.navLatest },
  { id: "world", label: UI.bn.navWorld },
  { id: "english", label: UI.bn.navEnglish },
];

export function SectionNav({ isHome = false }: { isHome?: boolean }) {
  const [stuck, setStuck] = useState(false);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      ([entry]) => setStuck(!entry.isIntersecting && entry.boundingClientRect.top < 0),
      { threshold: 0 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const href = (id: string) => (isHome ? `#${id}` : `/#${id}`);

  return (
    <>
      <div className="nav-sentinel" ref={sentinelRef} aria-hidden="true" />
      <nav className={`section-nav${stuck ? " stuck" : ""}`} aria-label={UI.bn.navPapers}>
        <div className="row">
          {ITEMS.map(({ id, label }) => (
            <a key={id} href={href(id)}>{label}</a>
          ))}
          <Link href="/papers">{UI.bn.navPapers}</Link>
        </div>
      </nav>
    </>
  );
}
