// Pure helpers behind the logo fill pass (`npm run logos:fill`).
import { describe, expect, it } from "vitest";
import { convertIco, fillCandidates, manifestSource } from "../scripts/logo-shared";
import type { Source } from "../src/lib/types";

const src: Source = {
  id: "daily-star", name: "The Daily Star", nameBn: "ডেইলি স্টার", lang: "en",
  region: "bd", kind: "daily", tier: 1, website: "https://www.thedailystar.net/",
  hosts: ["thedailystar.net"], reader: "full",
};

describe("fillCandidates", () => {
  it("walks conventional paths then the icon mirrors", () => {
    const urls = fillCandidates(src);
    expect(urls).toContain("https://www.thedailystar.net/apple-touch-icon.png");
    expect(urls).toContain("https://www.thedailystar.net/favicon.ico");
    expect(urls.some((u) => u.includes("google.com/s2/favicons?domain=www.thedailystar.net"))).toBe(true);
    expect(urls).toContain("https://icons.duckduckgo.com/ip3/www.thedailystar.net.ico");
  });
});

describe("convertIco", () => {
  it("rejects anything without ICO magic bytes without spawning sips", () => {
    expect(convertIco(Buffer.from("<html>not an icon</html>"))).toBeNull();
    expect(convertIco(Buffer.from([0x89, 0x50, 0x4e, 0x47]))).toBeNull();
  });
});

describe("manifestSource", () => {
  it("emits a stable, sorted, regenerable manifest", () => {
    const text = manifestSource(["samakal", "prothom-alo", "samakal", "daily-star"]);
    expect(text).toContain('export const LOGO_IDS: string[] = ["daily-star","prothom-alo","samakal"];');
    expect(text).toContain("export const hasLogo");
    // idempotent
    expect(manifestSource(["a"])).toBe(manifestSource(["a"]));
  });
});
