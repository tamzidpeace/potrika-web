// Ranking (spec §10.1): deterministic and explainable — tier weight ×
// freshness × feed position × reader bonus; near-identical titles merged
// within one language; per-paper caps; no analytics.
import type { Snapshot, SnapshotItem, Source, Topic } from "./types";
import { assignTopic } from "./topics";

export const DEFAULT_FAVOURITE_IDS = [
  "prothom-alo",
  "samakal",
  "daily-star",
  "bbc-bangla",
];

const RAIL_SIZE = 8;
const LATEST_SIZE = 18;
const WORLD_SIZE = 8;
const ENGLISH_SIZE = 8;
const FAVOURITES_POOL = 20;
const FIRST12_CAP = 3;
const PAGE_CAP = 5;

/** readerBonus: full/extract 1.0, native headlines 0.8, aggregator 0.6 */
function readerBonus(src: Source): number {
  if (src.reader === "full" || src.reader === "extract") return 1.0;
  const kind = src.feed?.kind;
  return kind === "bing-news" || kind === "google-news" ? 0.6 : 0.8;
}

export function scoreItem(item: SnapshotItem, src: Source, now: Date): number {
  const tierWeight = src.tier === 1 ? 1.0 : 0.6;

  let freshness = 0.6; // undated
  if (item.time) {
    const ageH = (now.getTime() - new Date(item.time).getTime()) / 3600_000;
    if (ageH <= 2) freshness = 1.0;
    else if (ageH >= 24) freshness = 0.35;
    else freshness = 1.0 + (0.35 - 1.0) * ((ageH - 2) / 22);
  }

  const position = item.position <= 3 ? 1.0 : item.position <= 8 ? 0.85 : 0.7;

  return tierWeight * freshness * position * readerBonus(src);
}

function normaliseTitle(t: string): string {
  const bnDigits = "০১২৩৪৫৬৭৮৯";
  const lowered = t
    .replace(/[০-৯]/g, (d) => String(bnDigits.indexOf(d)))
    .toLowerCase()
    .replace(/[!.,;:?'"()\-–—|]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return lowered;
}

const tokensOf = (t: string): Set<string> =>
  new Set(normaliseTitle(t).split(" ").filter((w) => w.length >= 4));

function jaccard(a: Set<string>, b: Set<string>): number {
  let inter = 0;
  for (const w of a) if (b.has(w)) inter += 1;
  const union = a.size + b.size - inter;
  return union === 0 ? 0 : inter / union;
}

/**
 * Merge near-identical titles within one language (spec §10.1). Input order
 * matters: the first occurrence wins (callers pass score-sorted items).
 */
export function dedupe(items: SnapshotItem[]): {
  kept: SnapshotItem[];
  dupes: Record<string, string[]>;
} {
  const kept: SnapshotItem[] = [];
  const dupes: Record<string, string[]> = {};
  const seen: { lang: string; tokens: Set<string> }[] = [];
  for (const item of items) {
    const tokens = tokensOf(item.title);
    const twinIndex = seen.findIndex(
      (s) =>
        s.lang === item.lang &&
        tokens.size > 0 &&
        jaccard(s.tokens, tokens) >= 0.9,
    );
    if (twinIndex >= 0) {
      const winner = kept[twinIndex];
      (dupes[winner.id] ??= []).push(item.id);
      continue;
    }
    kept.push(item);
    seen.push({ lang: item.lang, tokens });
  }
  return { kept, dupes };
}

const isAggregator = (src?: Source): boolean => {
  const kind = src?.feed?.kind;
  return kind === "bing-news" || kind === "google-news";
};

export function selectSections(
  items: SnapshotItem[],
  srcById: Map<string, Source>,
  now: Date,
): Pick<
  Snapshot,
  "rail" | "latest" | "world" | "english" | "favourites" | "byCategory" | "dupes"
> {
  const scored = items
    .map((it) => ({
      it,
      score: scoreItem(it, srcById.get(it.src) ?? ({} as Source), now),
    }))
    .sort((x, y) => y.score - x.score);
  const { kept, dupes } = dedupe(scored.map((s) => s.it));

  const perSource = new Map<string, number>();
  const bump = (sid: string) => perSource.set(sid, (perSource.get(sid) ?? 0) + 1);
  const canPlace = (it: SnapshotItem, slotIndex: number): boolean => {
    if ((perSource.get(it.src) ?? 0) >= PAGE_CAP) return false;
    if (slotIndex < 12 && (perSource.get(it.src) ?? 0) >= FIRST12_CAP) return false;
    return true;
  };

  // rail and latest are independent fills over the same score-sorted list —
  // the top story is legitimately both "the lead" and one of the newest 18.
  // slot counts rail+latest together for the first-12 cap; perSource covers
  // the whole page.
  const rail: string[] = [];
  const latest: string[] = [];
  let slot = 0;
  for (const it of kept) {
    if (rail.length >= RAIL_SIZE) break;
    if (isAggregator(srcById.get(it.src))) continue;
    if (!canPlace(it, slot)) continue;
    rail.push(it.id);
    bump(it.src);
    slot += 1;
  }
  for (const it of kept) {
    if (latest.length >= LATEST_SIZE) break;
    if (!canPlace(it, slot)) continue;
    latest.push(it.id);
    bump(it.src);
    slot += 1;
  }

  const pool = (filter: (it: SnapshotItem) => boolean, size: number) => {
    const ids: string[] = [];
    for (const it of kept) {
      if (ids.length >= size) break;
      if (!filter(it)) continue;
      if (!canPlace(it, Number.POSITIVE_INFINITY)) continue;
      ids.push(it.id);
      bump(it.src);
    }
    return ids;
  };

  const world = pool((it) => it.topic === "world", WORLD_SIZE);
  const english = pool((it) => it.lang === "en", ENGLISH_SIZE);
  const favourites = pool((it) => DEFAULT_FAVOURITE_IDS.includes(it.src), FAVOURITES_POOL);

  const byCategory = {} as Record<Topic, string[]>;
  const topics: Topic[] = ["national", "economy", "sports", "world", "tech", "general"];
  for (const t of topics) byCategory[t] = [];
  const itemById = new Map(items.map((i) => [i.id, i]));
  for (const id of latest) {
    const it = itemById.get(id);
    if (it) byCategory[it.topic].push(id);
  }

  return { rail, latest, world, english, favourites, byCategory, dupes };
}
