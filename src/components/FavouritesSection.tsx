"use client";

// প্রিয় পত্রিকার খবর (U22): items whose src ∈ getFavourites(), selected
// client-side from the full snapshot item map and ordered by score with the
// favouriteBoost ×1.3 (plan §10.1) — so a paper starred after the build still
// surfaces its items. localStorage-only; re-reads storage when a star flips.
import { useEffect, useState } from "react";
import Link from "next/link";
import { FavStar } from "./FavStar";
import { ItemRow } from "./ItemRow";
import { DEFAULT_FAVOURITE_IDS, getFavourites } from "@/lib/favourites";
import { scoreItem } from "@/lib/rank";
import { monogramColor, monogramLetter } from "@/lib/monogram";
import { UI } from "@/lib/ui-strings";
import type { SnapshotItem, Source } from "@/lib/types";

export const FAVOURITES_CHANGED = "potrika-favourites-changed";

/** Global constant (spec §10.1): favourite-source items rank ×1.3 — applied
 * here only, per plan line for U22. */
const FAVOURITE_BOOST = 1.3;

export function FavouritesSection({
  itemsById,
  srcById,
  now,
  panelSources,
}: {
  /** full snapshot item map — the section selects from it client-side */
  itemsById: Record<string, SnapshotItem>;
  srcById: Record<string, Source>;
  now: Date;
  /** papers shown in the panel rows; defaults to the four default favourites */
  panelSources?: Source[];
}) {
  const rows =
    panelSources ??
    DEFAULT_FAVOURITE_IDS.map((id) => srcById[id]).filter(
      (s): s is Source => Boolean(s),
    );
  const [favs, setFavs] = useState<string[]>([]);

  useEffect(() => {
    const read = () => setFavs(getFavourites());
    read();
    window.addEventListener(FAVOURITES_CHANGED, read);
    return () => window.removeEventListener(FAVOURITES_CHANGED, read);
  }, []);

  const scoreOf = (it: SnapshotItem): number =>
    scoreItem(it, srcById[it.src] ?? ({} as Source), now) * FAVOURITE_BOOST;
  const shown = Object.values(itemsById)
    .filter((it) => favs.includes(it.src))
    .sort((a, b) => scoreOf(b) - scoreOf(a))
    .slice(0, 8);

  return (
    <div className="two-up fav-split">
      <div className="col">
        {shown.map((it) => (
          <ItemRow
            key={it.id}
            item={it}
            s={srcById[it.src]}
            now={now}
          />
        ))}
        {shown.length === 0 ? (
          <p className="hintline">{UI.bn.favPanelNote}</p>
        ) : null}
      </div>
      <div>
        <div className="fav-panel">
          <h3>{UI.bn.favPanelTitle}</h3>
          <p className="note">{UI.bn.favPanelNote}</p>
          <div className="fav-list">
            {rows.map((s) => (
              <div className="row" key={s.id}>
                <span
                  className="logo-dot"
                  style={{ background: monogramColor(s.id), width: 24, height: 24, fontSize: 13 }}
                  aria-hidden="true"
                >
                  {monogramLetter(s.name, s.nameBn)}
                </span>
                <span className="nm">{s.nameBn ?? s.name}</span>
                <span style={{ marginLeft: "auto" }}>
                  <FavStar sourceId={s.id} />
                </span>
              </div>
            ))}
          </div>
          <p style={{ marginTop: 14 }}>
            <Link className="btn" href="/papers">{UI.bn.addAllPapers}</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
