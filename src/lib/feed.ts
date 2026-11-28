// Feed fetching and parsing (spec §7.1): rss/atom via feedsmith, news
// sitemaps via fast-xml-parser, bing/google news aggregator feeds. All
// fetching is server-side (spec §4: only 2/48 feeds allow CORS).
import { parseFeed } from "feedsmith";
import { XMLParser } from "fast-xml-parser";
import type { FeedKind, RawFeedEntry, Source } from "./types";

export class FeedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "FeedError";
  }
}

export interface FetchFeedOpts {
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
}

// The reader and the snapshot both identify as a normal browser, no cookies
// (spec §10.3 ethics posture).
export const BROWSER_UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";

const httpUrl = (u?: string | null): string | null => {
  if (!u) return null;
  return /^https?:\/\//i.test(u) ? u : null;
};

const toDate = (s?: string | null): string | null => {
  if (!s) return null;
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
};

type LooseRecord = Record<string, any>;

function collectImageCandidates(item: LooseRecord): string[] {
  const out: string[] = [];
  const push = (u?: string | null) => {
    const a = httpUrl(u);
    if (a && !out.includes(a)) out.push(a);
  };
  if (item.enclosure?.url) push(item.enclosure.url);
  for (const m of item.media?.contents ?? []) push(m.url);
  for (const m of item.media?.thumbnails ?? []) push(m.url);
  const html: string =
    item.content?.encoded ?? item.content ?? item.description ?? "";
  if (typeof html === "string") {
    for (const m of html.matchAll(/<img[^>]+src=["']([^"']+)["']/gi)) push(m[1]);
  }
  return out;
}

function entryLink(item: LooseRecord): string | null {
  if (typeof item.link === "string") return item.link;
  const links = item.links;
  if (Array.isArray(links)) {
    const alt = links.find((l) => l?.rel === "alternate" && l?.href);
    return (alt ?? links.find((l) => l?.href))?.href ?? null;
  }
  return null;
}

function entryDate(item: LooseRecord): string | null {
  return (
    toDate(item.published) ??
    toDate(item.updated) ??
    toDate(item.pubDate) ??
    toDate(item["dc:date"])
  );
}

/** Bing News RSS carries the real publisher URL in its `url=` parameter (spec §8). */
function resolveLink(kind: FeedKind, link: string): string {
  if (kind === "bing-news") {
    try {
      const real = new URL(link).searchParams.get("url");
      if (real && /^https?:\/\//i.test(real)) return real;
    } catch {
      /* fall through */
    }
  }
  return link;
}

function parseXmlFeed(kind: FeedKind, xml: string): RawFeedEntry[] {
  const parsed = parseFeed(xml);
  // rss/atom: feedsmith names the item list `items` (rss) or `entries` (atom);
  // its generated Feed union hides one of the two per type, so read loosely.
  const feed = parsed.feed as LooseRecord | undefined;
  const items: LooseRecord[] = (feed?.items ?? feed?.entries ?? []) as LooseRecord[];
  if (!Array.isArray(items)) throw new FeedError("feed has no item list");
  const entries: RawFeedEntry[] = [];
  let position = 0;
  for (const item of items) {
    const rawLink = entryLink(item);
    // publisher content is hostile (spec §4): only http(s) links may reach the
    // statically rendered page — the sitemap path gates through httpUrl() too
    const link = rawLink ? httpUrl(resolveLink(kind, rawLink)) : null;
    const title = typeof item.title === "string" ? item.title : "";
    if (!link || !title) continue;
    position += 1;
    const summaryHtml: string =
      (typeof item.content === "object" ? item.content?.encoded : item.content) ??
      item.description ??
      item.summary ??
      "";
    entries.push({
      title,
      link,
      publishedAt: entryDate(item),
      summaryHtml: typeof summaryHtml === "string" ? summaryHtml : "",
      imageCandidates: collectImageCandidates(item),
      position,
    });
  }
  return entries;
}

function parseNewsSitemap(xml: string): RawFeedEntry[] {
  const parser = new XMLParser({ ignoreAttributes: false });
  const doc = parser.parse(xml) as LooseRecord;
  if (doc.sitemapindex) {
    throw new FeedError("sitemap index is not a news feed");
  }
  const urlset = doc.urlset;
  const urls = urlset?.url
    ? Array.isArray(urlset.url)
      ? urlset.url
      : [urlset.url]
    : [];
  const entries: RawFeedEntry[] = [];
  let position = 0;
  for (const u of urls as LooseRecord[]) {
    const link = httpUrl(u.loc);
    if (!link) continue;
    const news = u.news ?? u["news:news"];
    const title =
      news?.title ?? news?.["news:title"] ?? (typeof u.loc === "string" ? "" : "");
    position += 1;
    entries.push({
      title: typeof title === "string" ? title : "",
      link,
      publishedAt: toDate(news?.publication_date ?? news?.["news:publication_date"] ?? u.lastmod),
      summaryHtml: "",
      imageCandidates: [],
      position,
    });
  }
  if (entries.length === 0) throw new FeedError("sitemap yielded no items");
  return entries;
}

export async function fetchFeed(
  src: Source,
  opts: FetchFeedOpts = {},
): Promise<RawFeedEntry[]> {
  const feed = src.feed;
  if (!feed) throw new FeedError(`${src.id} has no feed`);
  const { timeoutMs = 10_000, fetchImpl = fetch } = opts;

  let text: string;
  try {
    const res = await fetchImpl(feed.url, {
      signal: AbortSignal.timeout(timeoutMs),
      headers: { "User-Agent": BROWSER_UA },
    });
    if (!res.ok) throw new FeedError(`${src.id}: HTTP ${res.status}`);
    text = await res.text();
  } catch (e) {
    if (e instanceof FeedError) throw e;
    throw new FeedError(`${src.id}: fetch failed (${String(e)})`);
  }

  try {
    if (feed.kind === "sitemap") return parseNewsSitemap(text);
    return parseXmlFeed(feed.kind, text);
  } catch (e) {
    if (e instanceof FeedError) throw e;
    throw new FeedError(`${src.id}: unparseable feed (${String(e)})`);
  }
}
