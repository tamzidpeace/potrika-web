// Reader library (spec §9, Task 14): allow-listed URL validation, full/extract
// article resolution with redirect-host re-checking, section ordering for the
// prev/next walk, and the related-article picker. Nothing here ever fetches a
// host outside the source's allowlist — the /read route depends on that.
import { parseHTML } from "linkedom";
import { Readability } from "@mozilla/readability";
import { OVERRIDES } from "../../data/extract-overrides";
import { BROWSER_UA } from "./feed";
import { itemIdFor } from "./snapshot";
import { sanitizeArticleHtml } from "./sanitize";
import type { Snapshot, SnapshotItem, Source } from "./types";

export interface ArticleResult {
  kind: "article";
  html: string;
  title?: string;
}

export interface SummaryResult {
  kind: "summary";
}

export type ResolveResult = ArticleResult | SummaryResult;

const FETCH_TIMEOUT_MS = 10_000;
const MAX_REDIRECTS = 3;
const MIN_ARTICLE_CHARS = 250;

// Nav/share/ad-ish class or id fragments — removed before Readability scores
// the page. Deliberately conservative: junk with innocent class names is the
// per-site overrides' job (Task 19).
const JUNK_CLASS =
  /(advert|\bads?\b|-ad\b|banner|share|social|nav|menu|sidebar|comment|related|promo|subscribe|newsletter|popup|cookie|breadcrumb|tooltip|widget)/i;

const hostAllowed = (src: Source, hostname: string): boolean => {
  const h = hostname.toLowerCase();
  return src.hosts.some(
    (allowed) => h === allowed.toLowerCase() || h.endsWith(`.${allowed.toLowerCase()}`),
  );
};

/** http(s) + hostname ∈ src.hosts (exact or subdomain), else null. */
export function validateReaderUrl(src: Source, u: string): URL | null {
  let url: URL;
  try {
    url = new URL(u);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  if (!hostAllowed(src, url.hostname)) return null;
  return url;
}

const textLength = (html: string): number =>
  html.replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim().length;

/** DOM pass: per-site overrides + generic junk removal. Mutates the doc. */
function prepareDocument(src: Source, raw: string): Document | null {
  const { document } = parseHTML(raw);
  if (!document?.documentElement) return null;

  const ov = OVERRIDES[src.id];
  if (ov?.content) {
    const found = document.querySelector(ov.content);
    // narrow the doc to the chosen container; Readability then sees only it
    if (found && document.body) document.body.innerHTML = found.innerHTML;
  }
  for (const sel of ov?.remove ?? []) {
    for (const el of Array.from(document.querySelectorAll(sel))) el.remove();
  }
  // strip junk by class/id signature — but never remove a container that
  // holds the article's own prose (publishers wrap bodies in "-ad" branded
  // divs more often than you'd hope)
  for (const el of Array.from(document.querySelectorAll("[class],[id]"))) {
    const sig = `${el.getAttribute("class") ?? ""} ${el.getAttribute("id") ?? ""}`;
    if (!JUNK_CLASS.test(sig)) continue;
    let prose = false;
    for (const p of Array.from(el.querySelectorAll("p"))) {
      if ((p.textContent ?? "").trim().length > 200) {
        prose = true;
        break;
      }
    }
    if (!prose) el.remove();
  }
  return document;
}

function extractArticle(
  src: Source,
  raw: string,
): { html: string; title?: string } | null {
  const document = prepareDocument(src, raw);
  if (!document) return null;

  let parsed: { content?: string | null; title?: string | null } | null = null;
  try {
    parsed = new Readability(
      document as unknown as ConstructorParameters<typeof Readability>[0],
    ).parse();
  } catch {
    parsed = null;
  }
  if (!parsed?.content) return null;
  const html = sanitizeArticleHtml(parsed.content);
  if (textLength(html) < MIN_ARTICLE_CHARS) return null;
  return { html, title: parsed.title ?? undefined };
}

/**
 * full: `u` must match a snapshot item of that source (stored html), else
 * summary. extract: fetch (10 s, ≤3 redirects, final host re-checked),
 * extract, sanitise, require ≥250 chars — any failure degrades to summary.
 */
export async function resolveArticle(
  src: Source,
  u: string,
  loadFull: (itemId: string) => string | undefined,
  fetchImpl: typeof fetch = fetch,
): Promise<ResolveResult> {
  const url = validateReaderUrl(src, u);
  if (!url) return { kind: "summary" };

  if (src.reader === "full") {
    const html = loadFull(itemIdFor(src.id, url.href));
    return html ? { kind: "article", html } : { kind: "summary" };
  }
  if (src.reader !== "extract") return { kind: "summary" };

  // manual redirect walk: every hop's host is re-checked before fetching,
  // so a chain that escapes the allowlist stops immediately (no extra fetch).
  let target = url.href;
  let res: Response | undefined;
  try {
    for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
      const hopUrl = new URL(target);
      if (
        (hopUrl.protocol !== "https:" && hopUrl.protocol !== "http:") ||
        !hostAllowed(src, hopUrl.hostname)
      ) {
        return { kind: "summary" };
      }
      res = await fetchImpl(target, {
        redirect: "manual",
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
        headers: { "User-Agent": BROWSER_UA, Accept: "text/html" },
      });
      if (res.status >= 300 && res.status < 400) {
        const loc = res.headers.get("location");
        if (!loc) return { kind: "summary" };
        target = new URL(loc, target).href;
        continue;
      }
      break;
    }
  } catch {
    return { kind: "summary" };
  }
  if (!res || !res.ok) return { kind: "summary" };

  let body: string;
  try {
    body = await res.text();
  } catch {
    return { kind: "summary" };
  }
  const article = extractArticle(src, body);
  return article ? { kind: "article", ...article } : { kind: "summary" };
}

/**
 * The section (in plan order rail → latest → world → english → byCategory)
 * whose ordering drives prev/next on the read page; falls back to latest.
 */
export function sectionOrderFor(itemId: string, snapshot: Snapshot): string[] {
  for (const key of ["rail", "latest", "world", "english"] as const) {
    const section = snapshot[key];
    if (section?.includes(itemId)) return section;
  }
  const item = snapshot.items[itemId];
  if (item) {
    const cat = snapshot.byCategory[item.topic];
    if (cat?.includes(itemId)) return cat;
  }
  return snapshot.latest;
}

/** prev/next ids in snapshot order; null at the ends (or for unknown ids). */
export function neighbours(
  itemId: string,
  orderedIds: string[],
): { prev: string | null; next: string | null } {
  const i = orderedIds.indexOf(itemId);
  if (i === -1) return { prev: null, next: null };
  return {
    prev: i > 0 ? orderedIds[i - 1] : null,
    next: i < orderedIds.length - 1 ? orderedIds[i + 1] : null,
  };
}

/** ≤4 related: same-topic first, then same-source, self excluded. */
export function related(item: SnapshotItem, all: SnapshotItem[]): SnapshotItem[] {
  const topicMatch = all.filter((i) => i.id !== item.id && i.topic === item.topic);
  const sameSource = all.filter(
    (i) => i.id !== item.id && i.topic !== item.topic && i.src === item.src,
  );
  return [...topicMatch, ...sameSource].slice(0, 4);
}
