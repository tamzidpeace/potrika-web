// Tier re-probe from a live deployment (Task 18, U15): tiers are corrected to
// what the deployed site actually gets — Cloudflare-guarded outlets may serve
// a laptop but block Vercel's IPs, and vice versa. Run after deploying:
//   BASE_URL=https://potrika-web.vercel.app npm run reprobe
// For every source with a feed and a capability tier:
//   • extract/external-with-probe → GET BASE/read?src=<id>&u=<probeUrl>,
//     inspect data-reader-kind + article text length (summary ⇒ blocked).
//   • full → GET BASE/papers/<id>, take the newest item's /read link
//     (probeUrls go stale against hourly churn; the outlet page shows what a
//     user sees right now) and verify the article kind.
// Writes docs/vercel-reprobe-<host>-<date>.json {id, before, after, textChars}
// and prints suggested sources.ts tier corrections for the human to apply.
import { mkdirSync, writeFileSync } from "node:fs";
import { SOURCES } from "../data/sources";
import type { ReaderTier, Source } from "../src/lib/types";

const BASE = (process.env.BASE_URL ?? "https://potrika-web.vercel.app").replace(/\/$/, "");
const TIMEOUT_MS = 30_000;
const MIN_CHARS = 250;

interface Row {
  id: string;
  before: ReaderTier;
  after: "full-ok" | "article-thin" | "summary" | "feed-empty" | "error";
  textChars: number;
}

const stripTags = (h: string): string => h.replace(/<[^>]*>/g, "");

async function get(url: string): Promise<string | null> {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    return res.ok ? await res.text() : null;
  } catch {
    return null;
  }
}

function articleTextChars(html: string): number {
  const article = /<article[\s\S]*?<\/article>/.exec(html)?.[0] ?? "";
  return stripTags(article).replace(/\s+/g, " ").trim().length;
}

function readerKind(html: string): "article" | "summary" | null {
  const m = /data-reader-kind="(article|summary)"/.exec(html);
  return (m?.[1] as "article" | "summary") ?? null;
}

/** Newest /read links on the outlet page (href-escaped back to raw). */
function readLinks(outletHtml: string, max = 3): string[] {
  const out: string[] = [];
  for (const m of outletHtml.matchAll(/href="(\/read\?src=[^"]+)"/g)) {
    out.push(m[1].replace(/&amp;/g, "&"));
    if (out.length >= max) break;
  }
  return out;
}

async function probe(src: Source): Promise<Row> {
  const fail = (after: Row["after"]): Row => ({ id: src.id, before: src.reader, after, textChars: 0 });

  if (src.reader === "full") {
    // sample the newest few items — one brief shouldn't fail the tier
    const outletHtml = await get(`${BASE}/papers/${src.id}`);
    const hrefs = outletHtml ? readLinks(outletHtml) : [];
    if (hrefs.length === 0) return fail("feed-empty");
    let best = 0;
    let sawArticle = false;
    let lastKind: string | null = null;
    for (const href of hrefs) {
      const articleHtml = await get(`${BASE}${href}`);
      if (!articleHtml) continue;
      const kind = readerKind(articleHtml);
      lastKind = kind;
      const chars = kind === "article" ? articleTextChars(articleHtml) : 0;
      if (kind === "article") sawArticle = true;
      best = Math.max(best, chars);
      if (chars >= MIN_CHARS) return { id: src.id, before: src.reader, after: "full-ok", textChars: chars };
    }
    if (sawArticle) return { id: src.id, before: src.reader, after: "article-thin", textChars: best };
    return fail(lastKind === "summary" ? "summary" : "error");
  }

  if (!src.probeUrl) return fail(src.reader === "extract" ? "error" : "feed-empty");
  const html = await get(`${BASE}/read?src=${src.id}&u=${encodeURIComponent(src.probeUrl)}`);
  if (!html) return fail("error");
  const kind = readerKind(html);
  const chars = kind === "article" ? articleTextChars(html) : 0;
  if (kind === "article" && chars >= MIN_CHARS) return { id: src.id, before: src.reader, after: "full-ok", textChars: chars };
  if (kind === "article") return { id: src.id, before: src.reader, after: "article-thin", textChars: chars };
  return { id: src.id, before: src.reader, after: kind === "summary" ? "summary" : "error", textChars: chars };
}

async function main(): Promise<void> {
  const targets = SOURCES.filter((s) => s.feed); // shelf-only sources have nothing to probe
  const rows: Row[] = [];
  const queue = [...targets];
  const worker = async () => {
    for (;;) {
      const src = queue.shift();
      if (!src) return;
      rows.push(await probe(src));
    }
  };
  await Promise.all(Array.from({ length: 6 }, worker));
  rows.sort((a, b) => a.id.localeCompare(b.id));

  const host = new URL(BASE).host.replace(/[^a-z0-9.-]/gi, "");
  const date = new Date().toISOString().slice(0, 10);
  mkdirSync("docs", { recursive: true });
  const file = `docs/vercel-reprobe-${host}-${date}.json`;
  writeFileSync(file, JSON.stringify({ generatedAt: new Date().toISOString(), base: BASE, rows }, null, 2));

  const suggestions = rows.filter((r) => {
    if (r.after === "full-ok") return false;
    if (r.before === "extract" && (r.after === "summary" || r.after === "article-thin" || r.after === "error")) return true;
    if (r.before === "full" && r.after !== "feed-empty") return true; // full failing on the deployment
    return false;
  });

  console.log(`report: ${file}`);
  console.log(`${rows.filter((r) => r.after === "full-ok").length}/${rows.length} read OK from ${BASE}`);
  if (suggestions.length > 0) {
    console.log("\nsuggested tier corrections for data/sources.ts (probe file + convert-probe.mjs):");
    for (const r of suggestions) {
      const to = r.before === "full" ? "extract (if feed-carried html is the issue) or external" : "external";
      console.log(`  ${r.id}: ${r.before} → ${to}  (after=${r.after}, textChars=${r.textChars})`);
    }
  } else {
    console.log("no tier corrections suggested.");
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
