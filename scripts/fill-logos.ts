// Fill pass (`npm run logos:fill`, network needed): retry only the sources
// that have NO real logo yet. Round 1 hits the publisher directly (HTML icon
// links, curated header-logo URLs, conventional paths, ICO→PNG via `sips`,
// SVG rasterised by sharp) with full concurrency; round 2 falls back to the
// icon mirrors (Google S2, DuckDuckGo) at concurrency 2 with a stagger —
// burst-hitting S2 makes Google serve its grey-globe placeholder, which the
// byte-hash gate drops. Images under 32 px are dropped by the quality gate.
// Afterwards src/lib/logo-manifest.ts is regenerated from the merged outcome.
import { mkdirSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";
import { SOURCES } from "../data/sources";
import { LOGO_IDS } from "../src/lib/logo-manifest";
import {
  convertIco, fetchImage, fetchRaw, fetchText, fillCandidates,
  iconCandidates, manifestSource, writeLogoSet,
} from "./logo-shared";
import type { Source } from "../src/lib/types";

const OUT = "public/logos";
const DEBUG = !!process.env.LOGO_DEBUG;

/** Hand-verified brand assets for sites whose favicons are too small/blocked. */
const CURATED: Record<string, string[]> = {
  "daily-star": ["https://www.thedailystar.net/themes/custom/swallow/logo.svg"],
  "ajker-patrika": ["https://images.ajkerpatrika.com/logo.svg"],
  ntv: ["https://ncdn.ntvbd.com/sites/all/themes/sloth/logo.png"],
};

/** A usable image buffer: PNG/JPEG/WEBP bytes, or SVG source text for sharp. */
async function loadBuf(url: string): Promise<Buffer | null> {
  const img = await fetchImage(url);
  if (img) return img;
  const raw = await fetchRaw(url);
  if (!raw) return null;
  return convertIco(raw) ?? (raw[0] === 0x3c ? raw : null); // '<' = SVG
}

async function main(): Promise<void> {
  mkdirSync(OUT, { recursive: true });
  const targets = SOURCES.filter((s) => !LOGO_IDS.includes(s.id));
  console.log(`filling ${targets.length} sources without a real logo…`);

  // reference bytes of Google's "no favicon known" globe, fetched once
  let globeHash: string | null = null;
  const globe = await fetchRaw("https://www.google.com/s2/favicons?domain=zzz-no-such-host-qwx.example&sz=128");
  if (globe) globeHash = createHash("md5").update(globe).digest("hex");

  const ok = new Map<string, string>();

  const attempt = async (src: Source, urls: string[], isMirror: boolean): Promise<boolean> => {
    for (const url of urls) {
      const buf = await loadBuf(url);
      if (!buf) continue;
      if (isMirror && globeHash &&
          createHash("md5").update(buf).digest("hex") === globeHash) continue;
      if (await writeLogoSet(buf, src.id, OUT)) {
        ok.set(src.id, url);
        return true;
      }
      if (DEBUG) console.log(`  ${src.id}: unusable ${buf.length}b ${url.slice(0, 70)}`);
    }
    return false;
  };

  // round 1 — the publisher itself, full concurrency
  const queue = [...targets];
  const direct = async () => {
    for (;;) {
      const src = queue.shift();
      if (!src) return;
      const html = await fetchText(src.website);
      const seen = new Set<string>();
      const urls = [
        ...(CURATED[src.id] ?? []),
        ...(html ? iconCandidates(src, html) : []),
        ...fillCandidates(src).slice(0, 2), // conventional paths only — no mirrors yet
      ].filter((u) => (seen.has(u) ? false : (seen.add(u), true)));
      if (await attempt(src, urls, false)) {
        console.log(`  ✓ ${src.id}`);
      } else if (DEBUG) {
        console.log(`  · ${src.id}: round 1 missed`);
      }
    }
  };
  await Promise.all(Array.from({ length: 6 }, direct));

  // round 2 — icon mirrors, throttled so Google does not serve placeholders
  const rest = targets.filter((s) => !ok.has(s.id));
  const slowQueue = [...rest];
  const mirror = async (n: number) => {
    await sleep(n * 300);
    for (;;) {
      const src = slowQueue.shift();
      if (!src) return;
      if (await attempt(src, fillCandidates(src).slice(-2), true)) {
        console.log(`  ✓ ${src.id} (mirror)`);
      } else if (DEBUG) {
        console.log(`  · ${src.id}: mirrors missed`);
      }
      await sleep(400);
    }
  };
  await Promise.all([0, 1].map(mirror));

  const got = [...ok.keys()];
  const still = targets.filter((s) => !ok.has(s.id));
  const date = new Date().toISOString().slice(0, 10);
  writeFileSync("src/lib/logo-manifest.ts", manifestSource(
    SOURCES.filter((s) => ok.has(s.id) || LOGO_IDS.includes(s.id)).map((s) => s.id),
  ));
  const lines = [
    `# Logo fill — ${date}`,
    "",
    `Ran \`npm run logos:fill\` for ${targets.length} sources without a real logo:`,
    `${got.length} recovered, ${still.length} still monogram fallbacks.`,
    "",
    "## Recovered from",
    "",
    ...got.map((id) => `- ${id}: ${ok.get(id)}`),
    "",
    "## Still monogram",
    "",
    ...still.map((s) => `- ${s.id} (${s.name})`),
    "",
  ];
  writeFileSync(`docs/logo-fill-${date}.md`, lines.join("\n"));
  console.log(`done: ${got.length} recovered, ${still.length} still missing — see docs/logo-fill-${date}.md`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
