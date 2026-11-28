// One-off logo harvest (run manually: `npm run logos`, network needed).
// Task 17: for every source, try the site's apple-touch-icon / icon links /
// og:image (then /favicon.ico if PNG-magic), normalise to padded transparent
// squares at 96/192/512 px into public/logos/<id>-<size>.png — committed
// assets; builds never fetch logos. No usable image → generated monogram tile
// (palette colour + first Bangla grapheme, same primitives as the UI).
// Missing public/og.png is regenerated via `npm run icons`.
// Failures land in docs/logo-harvest-<date>.md.
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import sharp from "sharp";
import { SOURCES } from "../data/sources";
import { monogramColor, monogramLetter } from "../src/lib/monogram";
import type { Source } from "../src/lib/types";

const OUT = "public/logos";
const SIZES = [96, 192, 512];
const TIMEOUT_MS = 8000;
const CONCURRENCY = 6;
const BROWSER_UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0 Safari/537.36";

async function fetchText(url: string): Promise<string | null> {
  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: { "user-agent": BROWSER_UA },
    });
    return res.ok ? await res.text() : null;
  } catch {
    return null;
  }
}

/** Buffer only when the bytes are something sharp reads (PNG/JPEG/WEBP). */
async function fetchImage(url: string): Promise<Buffer | null> {
  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: { "user-agent": BROWSER_UA },
    });
    if (!res.ok) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    const png = buf.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]));
    const jpeg = buf[0] === 0xff && buf[1] === 0xd8;
    const webp = buf.subarray(0, 4).toString("latin1") === "RIFF";
    return png || jpeg || webp ? buf : null;
  } catch {
    return null;
  }
}

/** Icon/og candidates in priority order: apple-touch-icon → png icons → og → favicon.ico. */
export function iconCandidates(src: Source, html: string): string[] {
  let base: URL;
  try {
    base = new URL(src.website);
  } catch {
    return [];
  }
  const apple: string[] = [];
  const icons: string[] = [];
  const og: string[] = [];
  const push = (raw: string | undefined, into: string[]) => {
    if (!raw || raw.startsWith("data:")) return;
    try {
      into.push(new URL(raw, base).href);
    } catch {
      /* ignore malformed */
    }
  };
  for (const m of html.matchAll(/<link\b[^>]*>/gi)) {
    const tag = m[0];
    const rel = /rel=["']([^"']*)["']/i.exec(tag)?.[1] ?? "";
    const href = /href=["']([^"']*)["']/i.exec(tag)?.[1];
    if (!href) continue;
    if (/apple-touch-icon/i.test(rel)) push(href, apple);
    else if (/(^|\s)icon(\s|$)/i.test(rel)) push(href, icons);
  }
  const ogContent =
    /<meta[^>]+property=["']og:image["'][^>]*content=["']([^"']+)["']/i.exec(html)?.[1] ??
    /<meta[^>]+content=["']([^"']+)["'][^>]*property=["']og:image["']/i.exec(html)?.[1];
  push(ogContent, og);
  const rest = [...icons, ...og];
  try {
    rest.push(new URL("/favicon.ico", base).href); // only used if PNG-magic
  } catch {
    /* ignore */
  }
  // prefer raster-typed links inside `icons` before untyped ones
  const rasterFirst = [
    ...rest.filter((u) => /\.(png|jpe?g|webp)(\?|$)/i.test(u)),
    ...rest.filter((u) => !/\.(png|jpe?g|webp)(\?|$)/i.test(u)),
  ];
  return [...new Set([...apple, ...rasterFirst])];
}

const escapeXml = (s: string): string =>
  s.replace(/[<>&"']/g, (c) =>
    c === "<" ? "&lt;" : c === ">" ? "&gt;" : c === "&" ? "&amp;" : c === '"' ? "&quot;" : "&apos;",
  );

async function writeMonogram(src: Source): Promise<void> {
  const letter = monogramLetter(src.name, src.nameBn);
  const colour = monogramColor(src.id);
  for (const size of SIZES) {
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
    try {
      for (const size of SIZES) {
        await sharp(buf)
          .resize(size, size, {
            fit: "contain",
            background: { r: 0, g: 0, b: 0, alpha: 0 },
          })
          .png()
          .toFile(join(OUT, `${src.id}-${size}.png`));
      }
      return url;
    } catch {
      /* unreadable image bytes — try the next candidate */
    }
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
  console.log(
    `done: ${harvested.length} harvested, ${fellBack.length} monogram fallbacks — see docs/logo-harvest-${date}.md`,
  );
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
