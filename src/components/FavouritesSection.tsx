"use client";

// প্রিয় পত্রিকার খবর (U22): items from the visitor's favourite papers, with
// the favourites panel (default list, star toggles). localStorage-only — the
// section re-reads storage when a star flips.
import { useEffect, useState } from "react";
import Link from "next/link";
import { FavStar } from "./FavStar";
import { ItemRow } from "./ItemRow";
import { DEFAULT_FAVOURITE_IDS, getFavourites } from "@/lib/favourites";
import { monogramColor, monogramLetter } from "@/lib/monogram";
import { UI } from "@/lib/ui-strings";
import type { SnapshotItem, Source } from "@/lib/types";

export const FAVOURITES_CHANGED = "potrika-favourites-changed";

export function FavouritesSection({
  items,
  srcById,
  now,
  panelSources,
}: {
  items: SnapshotItem[];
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

  const shown = items.filter((it) => favs.includes(it.src)).slice(0, 8);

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
