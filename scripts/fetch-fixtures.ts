// Task 19 — fixture fetcher (`npm run fixtures`, network needed): saves two
// article pages per extract-tier source into tests/fixtures/articles/<id>/,
// with mechanically altered titles (proves extraction found THIS page's
// headline) and a manifest.json recording url / fetch date / nav-markers
// (chrome strings unique to the nav — the loop test asserts their absence).
// Committed artefacts; tests never fetch. Idempotent: existing dirs are kept.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { BROWSER_UA, fetchFeed } from "../src/lib/feed";
import { SOURCES } from "../data/sources";
import type { Source } from "../src/lib/types";

const OUT = "tests/fixtures/articles";
const PAGE_TIMEOUT_MS = 15_000;
const MAX_BYTES = 400_000;
const CONCURRENCY = 6;

interface FixtureMeta {
  file: string;
  url: string;
  titleMarker: string;
  alteredTitle: string;
  navMarkers: string[];
}

interface Manifest {
  id: string;
  fetchedAt: string;
  fixtures: FixtureMeta[];
}

async function fetchPage(url: string): Promise<string | null> {
  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(PAGE_TIMEOUT_MS),
      headers: { "user-agent": BROWSER_UA },
    });
    if (!res.ok) return null;
    const text = await res.text();
    // keep pathological pages from bloating the repo
    return text.length > MAX_BYTES ? text.slice(0, MAX_BYTES) : text;
  } catch {
    return null;
  }
}

const titleOf = (html: string): string =>
  /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1]?.trim() ?? "";

/** Texts that appear ONLY inside nav/header chrome — must vanish on extract. */
function navMarkers(html: string): string[] {
  const navBlocks = [...html.matchAll(/<(nav|header)\b[^>]*>([\s\S]*?)<\/\1>/gi)].map((m) => m[0]);
  if (navBlocks.length === 0) return [];
  const navOnly = navBlocks.join("");
  const rest = navBlocks.reduce((acc, b) => acc.replace(b, " "), html);
  const out = new Set<string>();
  for (const a of navOnly.matchAll(/<a\b[^>]*>([\s\S]*?)<\/a>/gi)) {
    const text = a[1].replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();
    if (text.length < 3 || text.length > 40) continue;
    if (rest.includes(text)) continue; // also in the article flow — not a chrome marker
    out.add(text);
    if (out.size >= 12) break;
  }
  return [...out];
}

const escapeAttr = (s: string): string => s.replace(/"/g, "&quot;").replace(/</g, "&lt;");

function alterTitle(html: string, title: string, id: string, slot: "a" | "b"): { html: string; marker: string; altered: string } {
  const marker = `পরীক্ষা-${id}-${slot}`;
  const altered = title ? `${marker} :: ${title}` : marker;
  // 1) replace literal occurrences (title tag + matching h1s)
  let patched = title ? html.split(title).join(altered) : html;
  // 2) force <title> and og:title to the altered string — Readability prefers
  //    og:title over <title>, and many sites' h1 differs from both
  patched = patched.replace(/<title[^>]*>[\s\S]*?<\/title>/i, `<title>${escapeAttr(altered)}</title>`);
  patched = patched.replace(
    /(property=["']og:title["'][^>]*content=["'])([^"']*)(["'])/i,
    (_m, p1: string, _c: string, p3: string) => `${p1}${escapeAttr(altered)}${p3}`,
  );
  patched = patched.replace(
    /(content=["'])([^"']*)(["'][^>]*property=["']og:title["'])/i,
    (_m, p1: string, _c: string, p3: string) => `${p1}${escapeAttr(altered)}${p3}`,
  );
  return { html: patched, marker, altered };
}

async function secondLink(src: Source, probeUrl?: string): Promise<string | null> {
  try {
    const raw = await fetchFeed(src, {});
    return raw.find((r) => r.link && r.link !== probeUrl)?.link ?? null;
  } catch {
    return null;
  }
}

async function harvest(src: Source): Promise<string[]> {
  const dir = join(OUT, src.id);
  if (existsSync(join(dir, "manifest.json"))) {
    return ["kept existing"];
  }
  const links = [...new Set([src.probeUrl, await secondLink(src, src.probeUrl)].filter(Boolean) as string[])];
  if (links.length === 0) return ["no links available"];

  const fixtures: FixtureMeta[] = [];
  const slots = ["a", "b"] as const;
  for (let i = 0; i < Math.min(2, links.length); i += 1) {
    const url = links[i];
    const html = await fetchPage(url);
    if (!html) continue;
    const title = titleOf(html);
    const markers = navMarkers(html);
    const { html: patched, marker, altered } = alterTitle(html, title, src.id, slots[i]);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, `${slots[i]}.html`), patched);
    fixtures.push({ file: `${slots[i]}.html`, url, titleMarker: marker, alteredTitle: altered, navMarkers: markers });
  }
  if (fixtures.length === 0) return ["pages unfetchable"];

  const manifest: Manifest = { id: src.id, fetchedAt: new Date().toISOString(), fixtures };
  writeFileSync(join(dir, "manifest.json"), JSON.stringify(manifest, null, 2));
  return ["ok", ...fixtures.map((f) => `${f.file} (markers: ${f.navMarkers.length})`)];
}

async function main(): Promise<void> {
  const targets = SOURCES.filter((s) => s.reader === "extract" && s.feed);
  const results = new Map<string, string[]>();
  const queue = [...targets];
  const worker = async () => {
    for (;;) {
      const src = queue.shift();
      if (!src) return;
      try {
        results.set(src.id, await harvest(src));
      } catch (e) {
        results.set(src.id, [e instanceof Error ? e.message : String(e)]);
      }
    }
  };
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));

  const failed = [...results].filter(([, v]) => v[0] !== "ok" && v[0] !== "kept existing");
  const date = new Date().toISOString().slice(0, 10);
  const lines = [
    `# Fixture fetch — ${date}`,
    "",
    `${results.size - failed.length}/${targets.length} extract sources have committed fixtures.`,
    "",
    "## Failures (no fixtures committed)",
    "",
    ...failed.map(([id, v]) => `- ${id}: ${v.join("; ")}`),
    "",
    "## Kept",
    "",
    ...[...results].filter(([, v]) => v[0] === "ok").map(([id, v]) => `- ${id}: ${v.slice(1).join("; ")}`),
    "",
  ];
  writeFileSync(`docs/fixture-fetch-${date}.md`, lines.join("\n"));
  for (const [id, v] of results) console.log(`${id}: ${v.join("; ")}`);
  console.log(`\nreport: docs/fixture-fetch-${date}.md`);
}

// readFileSync imported for future incremental use; keep the import honest
void readFileSync;
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
