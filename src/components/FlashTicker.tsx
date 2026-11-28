// Flash ticker (Mobbin: Quartz's top ticker strip) — the latest headlines
// crawl once under the dateline, newspaper-flash style. Decorative: the same
// stories all appear again in the sections below, so it is aria-hidden and
// reuses the footer ticker's track/half markup (hover pauses, reduced-motion
// stops it).
import { relativeTimeBn } from "@/lib/format";
import type { SnapshotItem, Source } from "@/lib/types";

export function FlashTicker({
  items,
  srcById,
}: {
  items: SnapshotItem[];
  srcById: Record<string, Source>;
}) {
  if (items.length === 0) return null;
  return (
    <div className="flash" aria-hidden="true">
      <div className="ticker-track flash-track">
        {[0, 1].map((half) => (
          <div className="ticker-half" key={half}>
            {items.map((it) => {
              const s = srcById[it.src];
              if (!s) return null;
              return (
                <span className="fh" key={`${half}-${it.id}`}>
                  <i>{s.nameBn ?? s.name}</i>
                  {relativeTimeBn(it.time, new Date())} · {it.title}
                </span>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
