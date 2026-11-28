// Outlet page helper: that source's newest ≤20 items, newest first (spec §10.2).
import type { Snapshot, SnapshotItem } from "./types";

export function outletItems(
  snapshot: Pick<Snapshot, "items">,
  sourceId: string,
): SnapshotItem[] {
  return Object.values(snapshot.items)
    .filter((it) => it.src === sourceId)
    .sort((a, b) => {
      const ta = a.time ? new Date(a.time).getTime() : 0;
      const tb = b.time ? new Date(b.time).getTime() : 0;
      return tb - ta;
    })
    .slice(0, 20);
}
