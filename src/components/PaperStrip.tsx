// The "সব পত্রিকা" strip (§10.1 step 7): pills with logo dots, item counts and
// a favourite star on each; a final pill leads to the full shelf.
import Link from "next/link";
import { FavStar } from "./FavStar";
import { SourceMonogram } from "./ItemRow";
import { toBnDigits } from "@/lib/format";
import { UI } from "@/lib/ui-strings";
import type { Source } from "@/lib/types";

export function PaperStrip({
  sources,
  counts,
  moreCount,
}: {
  sources: Source[];
  counts?: Record<string, number>;
  moreCount: number;
}) {
  return (
    <div className="paper-strip">
      {sources.map((s) => (
        <Link key={s.id} className="paper-pill" href={`/papers/${s.id}`}>
          <SourceMonogram src={s} />
          <span>
            <span className="nm">{s.nameBn ?? s.name}</span>{" "}
            {counts?.[s.id] !== undefined ? (
              <span className="cnt">{toBnDigits(counts[s.id])}</span>
            ) : null}
          </span>
          <FavStar sourceId={s.id} />
        </Link>
      ))}
      {moreCount > 0 ? (
        <Link className="paper-pill" href="/papers">
          <span className="logo-dot" style={{ background: "var(--ink)" }}>+</span>
          <span>
            <span className="nm">
              আরও {toBnDigits(moreCount)} {UI.bn.navPapers}
            </span>
          </span>
        </Link>
      ) : null}
    </div>
  );
}
