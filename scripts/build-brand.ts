// Regenerates public/brand/mark-light.png (the dark-mode mark) from the
// original navy public/brand/mark-dark.png (run manually: `npm run brand`).
// The fold cutlines in the source are OPAQUE WHITE pixels, so a CSS mask
// filled them with ink and turned the glyph into a solid blob — instead we
// recolour: navy → the exact dark-theme ink (cream #E9E2D6), whites become
// transparent so the dark page shows through, anti-aliased edges get a smooth
// luminance→alpha ramp. mark-dark.png is never modified (light mode keeps the
// original art, which the user confirmed is right).
import { writeFileSync } from "node:fs";
import sharp from "sharp";

const CREAM = { r: 0xe9, g: 0xe2, b: 0xd6 }; // == --ink in the dark theme
const LO = 0.72; // luminance ≤ LO renders fully opaque
const HI = 0.94; // luminance ≥ HI renders fully transparent

/** Luminance → ink opacity with an anti-aliasing ramp between LO and HI. */
export function inkAlpha(lum: number): number {
  if (lum <= LO) return 1;
  if (lum >= HI) return 0;
  return (HI - lum) / (HI - LO);
}

async function main(): Promise<void> {
  const { data, info } = await sharp("public/brand/mark-dark.png")
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  for (let i = 0; i < data.length; i += 4) {
    const alpha = data[i + 3] / 255;
    const lum =
      (0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]) / 255;
    const ink = inkAlpha(lum);
    data[i] = CREAM.r;
    data[i + 1] = CREAM.g;
    data[i + 2] = CREAM.b;
    data[i + 3] = Math.round(Math.min(alpha, 1) * ink * 255);
  }

  const out = await sharp(data, {
    raw: { width: info.width, height: info.height, channels: 4 },
  })
    .png()
    .toBuffer();
  writeFileSync("public/brand/mark-light.png", out);
  console.log(`mark-light.png regenerated (${info.width}x${info.height}, cream on transparent)`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
