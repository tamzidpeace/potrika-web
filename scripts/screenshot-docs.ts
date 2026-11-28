// README screenshots (`npm run shots`): boots nothing — point SHOT_BASE at a
// running production server (next build with a real snapshot + next start)
// and capture the main pages into docs/screenshots/. Themes go through the
// same localStorage key the ThemeSwitch uses (plain "light"/"dark"); PNGs are
// palette-quantised afterwards so the repo stays small.
import { mkdirSync, renameSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { chromium } from "@playwright/test";

const BASE = process.env.SHOT_BASE ?? "http://localhost:3311";
const OUT = "docs/screenshots";

const READ_URL =
  process.env.SHOT_READ_URL ??
  "/read?src=prothom-alo&u=" +
    encodeURIComponent(
      "https://www.prothomalo.com/sports/cricket/taamim-dilen-mushphiker-absrer-ghossnnaa",
    );

interface Shot {
  name: string;
  path: string;
  theme: "light" | "dark";
  fullPage?: boolean;
  before?: (page: import("@playwright/test").Page) => Promise<void>;
  wait?: string;
}

const SHOTS: Shot[] = [
  { name: "home-light", path: "/", theme: "light" },
  { name: "home-dark", path: "/", theme: "dark" },
  {
    name: "story-overlay",
    path: "/",
    theme: "dark",
    before: async (page) => {
      // pick a rail card that carries a real image, not the logo placeholder
      await page.locator(".story", { has: page.locator("img.bg") }).nth(2).click();
    },
    wait: ".story-view.open",
  },
  { name: "papers", path: "/papers", theme: "light" },
  { name: "outlet", path: "/papers/prothom-alo", theme: "light" },
  { name: "read", path: READ_URL, theme: "light", wait: ".reader-bar" },
];

async function main(): Promise<void> {
  mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ channel: "chrome" });

  for (const shot of SHOTS) {
    const context = await browser.newContext({
      viewport: { width: 1280, height: 900 },
      deviceScaleFactor: 2,
    });
    // the ThemeSwitch stores a plain string, not JSON
    await context.addInitScript((theme) => {
      localStorage.setItem("potrika-theme", String(theme));
    }, shot.theme);
    const page = await context.newPage();
    await page.goto(BASE + shot.path, { waitUntil: "networkidle" });
    // let the .rise entry animations finish so nothing is caught half-faded
    await page.waitForTimeout(1400);
    if (shot.before) await shot.before(page);
    if (shot.wait) await page.waitForSelector(shot.wait, { timeout: 15_000 });
    await page.waitForTimeout(1200);
    const file = join(OUT, `${shot.name}.png`);
    await page.screenshot({ path: file, fullPage: shot.fullPage ?? false });
    // palette-quantise: ~3-4x smaller PNGs, visually identical for docs
    const small = join(OUT, `${shot.name}.small.png`);
    await sharp(file).png({ palette: true, quality: 90, effort: 7 }).toFile(small);
    renameSync(small, file);
    console.log("shot:", file);
    await context.close();
  }

  await browser.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
