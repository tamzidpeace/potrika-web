// Full logo harvest (run manually: `npm run logos`, network needed).
// Task 17: for every source, try the site's apple-touch-icon / icon links /
// og:image (then /favicon.ico if PNG-magic), normalise to padded transparent
// squares at 96/192/512 px into public/logos/<id>-<size>.png — committed
// assets; builds never fetch logos. No usable image → generated monogram tile
// (palette colour + first Bangla grapheme, same primitives as the UI).
// Missing public/og.png is regenerated via `npm run icons`.
// Failures land in docs/logo-harvest-<date>.md.
// Regenerates src/lib/logo-manifest.ts (via manifestSource) so the UI never
// drifts from what was actually harvested.
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import sharp from "sharp";
import { SOURCES } from "../data/sources";
import { monogramColor, monogramLetter } from "../src/lib/monogram";
import {
  fetchImage, fetchText, iconCandidates, manifestSource, writeLogoSet,
} from "./logo-shared";
import type { Source } from "../src/lib/types";

const OUT = "public/logos";
const CONCURRENCY = 6;

const escapeXml = (s: string): string =>
  s.replace(/[<>&"']/g, (c) =>
    c === "<" ? "&lt;" : c === ">" ? "&gt;" : c === "&" ? "&amp;" : c === '"' ? "&quot;" : "&apos;",
  );

async function writeMonogram(src: Source): Promise<void> {
  const letter = monogramLetter(src.name, src.nameBn);
  const colour = monogramColor(src.id);
  for (const size of [96, 192, 512]) {
    const fontSize = Math.round(size * 0.42);
    const svg =
      `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}">` +
      `<rect width="${size}" height="${size}" rx="${Math.round(size * 0.22)}" fill="${colour}"/>` +
      `<text x="50%" y="50%" dy=".36em" font-family="Noto Sans Bengali, sans-serif" ` +
      `font-size="${fontSize}" fill="#FAF7F2" text-anchor="middle">${escapeXml(letter)}</text></svg>`;
    await sharp(Buffer.from(svg)).png().toFile(join(OUT, `${src.id}-${size}.png`));
  }
}

async function harvest(src: Source): Promise<string> {
  const html = await fetchText(src.website);
  for (const url of html ? iconCandidates(src, html) : []) {
    const buf = await fetchImage(url);
    if (!buf) continue;
    if (await writeLogoSet(buf, src.id, OUT)) return url;
  }
  await writeMonogram(src);
  return "monogram fallback";
}

async function main(): Promise<void> {
  mkdirSync(OUT, { recursive: true });

  if (!existsSync("public/og.png")) {
    console.log("public/og.png missing — running npm run icons");
    spawnSync("npm", ["run", "icons"], { stdio: "inherit" });
  }

  const results = new Map<string, string>();
  const queue = [...SOURCES];
  const worker = async () => {
    for (;;) {
      const src = queue.shift();
      if (!src) return;
      results.set(src.id, await harvest(src));
    }
  };
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));

  const harvested = SOURCES.filter((s) => results.get(s.id) !== "monogram fallback");
  const fellBack = SOURCES.filter((s) => results.get(s.id) === "monogram fallback");
  const date = new Date().toISOString().slice(0, 10);
  const lines = [
    `# Logo harvest — ${date}`,
    "",
    `Ran \`npm run logos\`: ${harvested.length}/${SOURCES.length} sources got real images`,
    `(96/192/512 px, padded, \`public/logos/<id>-<size>.png\`, committed);`,
    `${fellBack.length} fell back to generated monogram tiles.`,
    "",
    "## Monogram fallbacks",
    "",
    ...fellBack.map((s) => `- ${s.id} (${s.name})`),
    "",
    "## Harvested from",
    "",
    ...harvested.map((s) => `- ${s.id}: ${results.get(s.id)}`),
    "",
  ];
  writeFileSync(`docs/logo-harvest-${date}.md`, lines.join("\n"));
  writeFileSync("src/lib/logo-manifest.ts", manifestSource(harvested.map((s) => s.id)));
  console.log(
    `done: ${harvested.length} harvested, ${fellBack.length} monogram fallbacks — see docs/logo-harvest-${date}.md`,
  );
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
