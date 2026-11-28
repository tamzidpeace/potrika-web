// App icons + OG image (spec §12): sharp at build time, results committed.
// Paper background + the navy brand mark — no text, so no Bangla-render risk.
import { mkdirSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const mark = join(root, "public", "brand", "mark-dark.png");
const out = join(root, "public", "icons");
mkdirSync(out, { recursive: true });

const PAPER = { r: 250, g: 247, b: 242, alpha: 1 };

async function tile(size, file) {
  const inner = Math.round(size * 0.62);
  const markBuf = await sharp(mark)
    .resize(inner, inner, { fit: "inside" })
    .png()
    .toBuffer();
  const buf = await sharp({
    create: { width: size, height: size, channels: 4, background: PAPER },
  })
    .composite([{ input: markBuf, gravity: "centre" }])
    .png()
    .toBuffer();
  writeFileSync(join(out, file), buf);
  console.log("icon", file);
}

await tile(512, "icon-512.png");
await tile(192, "icon-192.png");
await tile(180, "apple-touch-icon.png");
await tile(32, "favicon-32.png");

// static OG image: paper background, centered mark (no Bangla text — see the
// spec's share-image risk note; a text variant can come later once verified)
const ogW = 1200, ogH = 630;
const markBuf = await sharp(mark).resize(320, 320, { fit: "inside" }).png().toBuffer();
const og = await sharp({
  create: { width: ogW, height: ogH, channels: 4, background: PAPER },
})
  .composite([{ input: markBuf, gravity: "centre" }])
  .png()
  .toBuffer();
writeFileSync(join(root, "public", "og.png"), og);
console.log("og.png");
