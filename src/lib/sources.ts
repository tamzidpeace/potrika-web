// The curated source registry (spec §8) plus derived lookups used across the
// site. The list lives in data/sources.ts — one-line edits add or remove outlets.
import { SOURCES } from "../../data/sources";
import type { Source } from "./types";

export { SOURCES };

export const sourceById: Map<string, Source> = new Map(
  SOURCES.map((s) => [s.id, s]),
);

export function getSource(id: string): Source | undefined {
  return sourceById.get(id);
}

export interface ShelfGroup {
  title: string;
  ids: string[];
}

// Shelf grouping (spec §10.2): derived from kind + region + lang — no extra
// data. Order: বাংলা দৈনিক ও অনলাইন · ইংরেজি পত্রিকা · টিভি ও নিউজ চ্যানেল ·
// ম্যাগাজিন · আন্তর্জাতিক.
export const SHELF_GROUPS: ShelfGroup[] = (() => {
  const bd = SOURCES.filter((s) => s.region === "bd");
  const groups: ShelfGroup[] = [
    {
      title: "বাংলা দৈনিক ও অনলাইন",
      ids: bd
        .filter((s) => s.lang === "bn" && (s.kind === "daily" || s.kind === "online"))
        .map((s) => s.id),
    },
    {
      title: "ইংরেজি পত্রিকা",
      ids: bd.filter((s) => s.lang === "en").map((s) => s.id),
    },
    {
      title: "টিভি ও নিউজ চ্যানেল",
      ids: bd.filter((s) => s.kind === "tv").map((s) => s.id),
    },
    {
      title: "ম্যাগাজিন",
      ids: SOURCES.filter((s) => s.kind === "magazine").map((s) => s.id),
    },
    {
      title: "আন্তর্জাতিক",
      ids: SOURCES.filter((s) => s.region === "intl").map((s) => s.id),
    },
  ];
  return groups.filter((g) => g.ids.length > 0);
})();
