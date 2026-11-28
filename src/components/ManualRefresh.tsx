"use client";

// Manual refresh (U24): refetches the newest static snapshot from the CDN and
// reloads — no function runs. Also renders the quiet staleness line when the
// snapshot is older than 3 hours (spec §7.1).
import { UI } from "@/lib/ui-strings";

const STALE_MS = 3 * 3600_000;

export function ManualRefresh({ generatedAt }: { generatedAt: string | null }) {
  const stale =
    generatedAt !== null && Date.now() - new Date(generatedAt).getTime() > STALE_MS;

  const refresh = async () => {
    try {
      await fetch(location.href, { cache: "reload" });
    } catch {
      /* offline — the reload still serves the last deployment */
    }
    location.reload();
  };

  return (
    <span className="update" style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
      <span>
        <span className="tick">●</span> {UI.bn.fetchedAt}
      </span>
      <button
        type="button"
        className="icon-btn"
        title={UI.bn.refreshTitle}
        aria-label={UI.bn.refreshTitle}
        onClick={refresh}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M21 12a9 9 0 1 1-2.64-6.36" />
          <polyline points="21 3 21 8 16 8" />
        </svg>
      </button>
      {stale ? <span className="hintline">{UI.bn.stale}</span> : null}
    </span>
  );
}
