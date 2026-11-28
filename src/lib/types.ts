// Domain types for Potrika Web — the shape of every contract between the
// snapshot pipeline, the pages and the reader. Spec §8/§7.1.

export type FeedKind = "rss" | "atom" | "sitemap" | "bing-news" | "google-news";
export type ReaderTier = "full" | "extract" | "external";
export type Topic = "national" | "economy" | "sports" | "world" | "tech" | "general";
export type Lang = "bn" | "en";

export interface Source {
  /** stable slug, e.g. "prothom-alo" */
  id: string;
  /** Latin name */
  name: string;
  /** Bangla name, when one exists */
  nameBn?: string;
  lang: Lang;
  region: "bd" | "intl";
  kind: "daily" | "online" | "tv" | "agency" | "magazine" | "international";
  /** 1 = flagship (lead placement), 2 = regular */
  tier: 1 | 2;
  website: string;
  /** domains the reader may fetch for this source */
  hosts: string[];
  /** omitted for shelf-only sources */
  feed?: { kind: FeedKind; url: string };
  /** best verified capability */
  reader: ReaderTier;
  /** article URL the probe verified, used by scripts/reprobe.mjs */
  probeUrl?: string;
  logo?: string;
}

/** One parsed-but-unnormalised feed entry (Task: feed parsing). */
export interface RawFeedEntry {
  title: string;
  link: string;
  publishedAt: string | null;
  summaryHtml: string;
  imageCandidates: string[];
  /** 1-based rank inside the feed */
  position: number;
}

/** A normalised feed item (Task: normalisation). */
export interface FeedItem {
  sourceId: string;
  title: string;
  link: string;
  /** ISO 8601; aggregator dates are unreliable */
  publishedAt: string | null;
  summary: string;
  image: string | null;
  /** 1-based rank inside the feed */
  position: number;
  /** false when the date comes from an aggregator or is missing */
  dated: boolean;
}

/** One headline in the static snapshot (spec §7.1 — ≤20/source, ≤200 chars). */
export interface SnapshotItem {
  /** sha1(sourceId + '|' + link), first 12 hex chars */
  id: string;
  src: string;
  title: string;
  link: string;
  /** ISO 8601, null if undated */
  time: string | null;
  summary: string;
  image: string | null;
  topic: Topic;
  lang: Lang;
  /** feed rank (scoring input, spec §10.1) */
  position: number;
}

export interface Snapshot {
  generatedAt: string;
  /** by item id */
  items: Record<string, SnapshotItem>;
  /** story rail (U30) — ≤8 ids */
  rail: string[];
  /** newest 18 */
  latest: string[];
  world: string[];
  english: string[];
  /** candidate pool for the default favourites section (U22) */
  favourites: string[];
  byCategory: Record<Topic, string[]>;
  /** merged near-duplicates: kept id -> losing ids (shown as "একই খবর") */
  dupes: Record<string, string[]>;
}

export interface Meta {
  generatedAt: string;
  feeds: Record<string, { ok: boolean; items: number; ms: number; error?: string }>;
}

export interface SearchEntry {
  /** title */
  t: string;
  /** source name */
  s: string;
  /** link */
  u: string;
}
