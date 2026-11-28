// Shared logo-harvest primitives for `npm run logos` (build-logos.ts) and
// `npm run logos:fill` (fill-logos.ts). Pure helpers + fetchers + the padded
// square writer and the manifest text generator.
import { readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import sharp from "sharp";
import type { Source } from "../src/lib/types";

export const SIZES = [96, 192, 512];
export const TIMEOUT_MS = 8000;
export const BROWSER_UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0 Safari/537.36";

export async function fetchText(url: string): Promise<string | null> {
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

/** Raw bytes of any 2xx response; null on failure. */
export async function fetchRaw(url: string): Promise<Buffer | null> {
  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: { "user-agent": BROWSER_UA },
    });
    return res.ok ? Buffer.from(await res.arrayBuffer()) : null;
  } catch {
    return null;
  }
}

/** Buffer only when the bytes are something sharp reads (PNG/JPEG/WEBP). */
export async function fetchImage(url: string): Promise<Buffer | null> {
  const buf = await fetchRaw(url);
  if (!buf) return null;
  const png = buf.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]));
  const jpeg = buf[0] === 0xff && buf[1] === 0xd8;
  const webp = buf.subarray(0, 4).toString("latin1") === "RIFF";
  return png || jpeg || webp ? buf : null;
}

const isIco = (buf: Buffer): boolean =>
  buf.subarray(0, 4).equals(Buffer.from([0x00, 0x00, 0x01, 0x00]));

/** ICO → PNG via macOS `sips` (ImageIO reads ICO); null when unavailable. */
export function convertIco(buf: Buffer | null): Buffer | null {
  if (!buf || !isIco(buf)) return null;
  const tmp = `/tmp/potrika-${Date.now()}-${Math.random().toString(36).slice(2)}.ico`;
  const out = `${tmp}.png`;
  try {
    writeFileSync(tmp, buf);
    const { status } = spawnSync("sips", ["-s", "format", "png", tmp, "--out", out], {
      stdio: "ignore",
    });
    return status === 0 ? readFileSync(out) : null;
  } catch {
    return null;
  } finally {
    try { unlinkSync(tmp); } catch { /* already gone */ }
    try { unlinkSync(out); } catch { /* never created */ }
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

/**
 * Wider candidates for sites whose HTML gave nothing: conventional paths,
 * Google's favicon service (PNG, honours sz), DuckDuckGo's icon mirror.
 * (Google's grey-globe placeholder is rejected later by byte hash.)
 */
export function fillCandidates(src: Source): string[] {
  let host = "";
  try {
    host = new URL(src.website).host;
  } catch {
    return [];
  }
  return [
    ...iconCandidates(src, ""),
    `https://${host}/apple-touch-icon.png`,
    `https://${host}/favicon.ico`,
    `https://www.google.com/s2/favicons?domain=${host}&sz=128`,
    `https://icons.duckduckgo.com/ip3/${host}.ico`,
  ];
}

/** Resize to padded transparent squares at every size; false if unreadable. */
export async function writeLogoSet(buf: Buffer, id: string, out: string): Promise<boolean> {
  try {
    const meta = await sharp(buf).metadata();
    if ((meta.width ?? 0) < 32) return false; // too blurry to be worth it
    for (const size of SIZES) {
      await sharp(buf)
        .resize(size, size, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
        .png()
        .toFile(`${out}/${id}-${size}.png`);
    }
    return true;
  } catch {
    return false;
  }
}

/** Regenerated text of src/lib/logo-manifest.ts (ids sorted, stable output). */
export function manifestSource(ids: string[]): string {
  const sorted = [...new Set(ids)].sort();
  return (
    "// GENERATED — committed manifest of sources with a REAL harvested logo\n" +
    "// (the other outlets render the live monogram tile). `npm run logos` and\n" +
    "// `npm run logos:fill` regenerate this; do not edit by hand.\n" +
    `export const LOGO_IDS: string[] = [${sorted.map((i) => `"${i}"`).join(",")}];\n` +
    "\n" +
    "export const hasLogo = (id: string): boolean => LOGO_IDS.includes(id);\n"
  );
}
