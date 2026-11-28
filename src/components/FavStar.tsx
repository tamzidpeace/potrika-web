"use client";

// The favourite star (U22): toggles the paper in localStorage; the server
// render starts neutral and the effect syncs to the stored state (no
// hydration mismatch). Other components listen to FAVOURITES_CHANGED to
// re-read the list.
import { useEffect, useState } from "react";
import { getFavourites, toggleFavourite } from "@/lib/favourites";
import { FAVOURITES_CHANGED } from "./FavouritesSection";
import { UI } from "@/lib/ui-strings";

const STAR = (
  <svg viewBox="0 0 24 24">
    <path d="M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6-5.4-3-5.4 3 1.1-6L3.2 9.4l6.1-.8z" />
  </svg>
);

export function FavStar({ sourceId }: { sourceId: string }) {
  const [fav, setFav] = useState(false);

  useEffect(() => {
    setFav(getFavourites().includes(sourceId));
  }, [sourceId]);

  return (
    <button
      type="button"
      className={`star${fav ? " fav" : ""}`}
      aria-label={fav ? UI.bn.starRemove : UI.bn.starAdd}
      title={fav ? UI.bn.starRemove : UI.bn.starAdd}
      onClick={() => {
        const next = toggleFavourite(sourceId);
        setFav(next);
        window.dispatchEvent(new Event(FAVOURITES_CHANGED));
      }}
    >
      {STAR}
    </button>
  );
}
