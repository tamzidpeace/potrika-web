// Feed item normalisation (spec §7.1/§8): title cleaning, plain-text summaries
// capped at 200 characters, image picking, date handling. Aggregator dates are
// treated as unreliable (spec §8 note).
import type { FeedItem, RawFeedEntry, Source } from "./types";

const SUMMARY_MAX = 200;

/** Strip a trailing " - Paper" / " | Paper" / " – Paper" suffix and collapse whitespace. */
export function cleanTitle(title: string, sourceName?: string): string {
  let t = title.replace(/\s+/g, " ").trim();
  if (sourceName) {
    const esc = sourceName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    t = t.replace(new RegExp(`\\s*[-–|]\\s*${esc}\\s*$`, "u"), "");
  }
  return t.trim();
}

/** Decode the handful of entities that survive text-only summaries. */
function decodeEntities(s: string): string {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&nbsp;/g, " ");
}

/** HTML → plain text, whitespace-collapsed, hard-capped at 200 chars on a word boundary. */
export function toSummary(html: string, max: number = SUMMARY_MAX): string {
  const text = decodeEntities(html.replace(/<[^>]*>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const lastSpace = cut.lastIndexOf(" ");
  return (lastSpace > 0 ? cut.slice(0, lastSpace) : cut).trim();
}

/** First usable http(s) image from the candidates collected at parse time. */
export function pickImage(item: RawFeedEntry): string | null {
  for (const c of item.imageCandidates) {
    if (/^https?:\/\//i.test(c)) return c;
  }
  return null;
}

export function normaliseItem(
  src: Source,
  raw: RawFeedEntry,
  position: number,
): FeedItem {
  // Aggregator-derived dates are unreliable (spec §8) — items from bing/google
  // feeds are marked undated even when a date string exists.
  const aggregated = src.feed?.kind === "bing-news" || src.feed?.kind === "google-news";
  const publishedAt = aggregated ? null : raw.publishedAt;
  return {
    sourceId: src.id,
    title: cleanTitle(raw.title, src.name),
    link: raw.link,
    publishedAt,
    summary: toSummary(raw.summaryHtml),
    image: pickImage(raw),
    position: raw.position ?? position,
    dated: publishedAt !== null,
  };
}
