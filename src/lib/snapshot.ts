// Snapshot builder (spec §7.1): fetch every feed (8 at a time, 10 s timeout),
// normalise, rank, sanitise full-source article HTML, and produce the static
// artefacts. A feed that fails is recorded in meta.json and skipped — the
// build never fails because of a feed.
import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fetchFeed } from "./feed";
import { normaliseItem } from "./normalize";
import { sanitizeArticleHtml } from "./sanitize";
import { selectSections } from "./rank";
import { assignTopic } from "./topics";
import type { Meta, SearchEntry, Snapshot, SnapshotItem, Source } from "./types";

export const ITEMS_PER_SOURCE = 20;

export interface SnapshotBuildOpts {
  fetchImpl?: typeof fetch;
  now?: Date;
  concurrency?: number;
}

export interface SnapshotArtifacts {
  snapshot: Snapshot;
  meta: Meta;
  /** full-source article HTML: sourceId -> itemId -> sanitised html */
  full: Record<string, Record<string, string>>;
  searchIndex: SearchEntry[];
}

export const itemIdFor = (sourceId: string, link: string): string =>
  createHash("sha1").update(`${sourceId}|${link}`).digest("hex").slice(0, 12);

/** The reader hashes new URL(u).href — ids must be built from the same
 * normalized shape (lowercased host, default port dropped, encoded path) or
 * full/<src>.json lookups silently miss on non-ascii / quirky feed links. */
const normalizedHref = (link: string): string => {
  try {
    return new URL(link).href;
  } catch {
    return link;
  }
};

export async function buildSnapshot(
  sources: Source[],
  opts: SnapshotBuildOpts = {},
): Promise<SnapshotArtifacts> {
  const now = opts.now ?? new Date();
  const concurrency = Math.min(opts.concurrency ?? 8, sources.length);
  const fetchImpl = opts.fetchImpl ?? fetch;

  const meta: Meta = { generatedAt: now.toISOString(), feeds: {} };
  const items: Record<string, SnapshotItem> = {};
  const full: Record<string, Record<string, string>> = {};
  const searchIndex: SearchEntry[] = [];

  // fetch with bounded concurrency
  const queue = [...sources];
  const worker = async () => {
    for (;;) {
      const src = queue.shift();
      if (!src) return;
      const started = Date.now();
      if (!src.feed) {
        meta.feeds[src.id] = { ok: false, items: 0, ms: 0, error: "no feed (shelf only)" };
        continue;
      }
      try {
        const raw = await fetchFeed(src, { fetchImpl });
        const sliced = raw.slice(0, ITEMS_PER_SOURCE);
        const normalised = sliced.map((r) => normaliseItem(src, r, r.position));
        for (const item of normalised) {
          const topic = assignTopic(item.title, src);
          const id = itemIdFor(src.id, normalizedHref(item.link));
          items[id] = {
            id,
            src: src.id,
            title: item.title,
            link: item.link,
            time: item.publishedAt,
            summary: item.summary,
            image: item.image,
            topic,
            lang: src.lang,
            position: item.position,
          };
          searchIndex.push({ t: item.title, s: src.name, u: item.link });
        }
        // full sources: article HTML rides in the feed (spec §8 tier R-full)
        if (src.reader === "full") {
          const articles: Record<string, string> = {};
          for (const r of sliced) {
            if (!r.summaryHtml) continue;
            const id = itemIdFor(src.id, normalizedHref(r.link));
            articles[id] = sanitizeArticleHtml(r.summaryHtml);
          }
          full[src.id] = articles;
        }
        meta.feeds[src.id] = { ok: true, items: normalised.length, ms: Date.now() - started };
      } catch (e) {
        meta.feeds[src.id] = {
          ok: false,
          items: 0,
          ms: Date.now() - started,
          error: e instanceof Error ? e.message : String(e),
        };
      }
    }
  };
  await Promise.all(
    Array.from({ length: concurrency }, () => worker()),
  );

  const sections = selectSections(Object.values(items), new Map(sources.map((s) => [s.id, s])), now);
  const snapshot: Snapshot = {
    generatedAt: now.toISOString(),
    items,
    ...sections,
  };

  return { snapshot, meta, full, searchIndex };
}

export function writeSnapshot(
  dir: string,
  artifacts: SnapshotArtifacts,
): void {
  const { snapshot, meta, full, searchIndex } = artifacts;
  const write = (path: string, data: unknown) => {
    const file = join(dir, path);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, JSON.stringify(data));
  };
  write("snapshot.json", snapshot);
  write("meta.json", meta);
  for (const [sourceId, articles] of Object.entries(full)) {
    write(join("full", `${sourceId}.json`), { generatedAt: snapshot.generatedAt, articles });
  }
  write("search-index.json", searchIndex);
}
