import { describe, expect, it } from "vitest";
import { SOURCES } from "../data/sources";
import { SHELF_GROUPS, sourceById } from "../src/lib/sources";

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

describe("sources registry", () => {
  it("ships the curated list (~85+ outlets)", () => {
    expect(SOURCES.length).toBeGreaterThanOrEqual(85);
  });

  it("has unique slug-shaped ids", () => {
    const ids = SOURCES.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(SLUG);
  });

  it("contains the four default favourite papers", () => {
    for (const id of ["prothom-alo", "samakal", "daily-star", "bbc-bangla"]) {
      expect(sourceById.has(id), `missing ${id}`).toBe(true);
    }
  });

  it("gives every readable source a host allowlist and a feed", () => {
    for (const s of SOURCES) {
      if (s.reader !== "external") {
        expect(s.hosts.length, `${s.id} hosts`).toBeGreaterThan(0);
        expect(s.feed, `${s.id} feed`).toBeDefined();
      }
    }
  });

  it("keeps aggregator feeds only on external readers", () => {
    for (const s of SOURCES) {
      if (s.feed?.kind === "bing-news" || s.feed?.kind === "google-news") {
        expect(s.reader, s.id).toBe("external");
      }
    }
  });

  it("clamps tier to 1|2 and keeps the flagships", () => {
    for (const s of SOURCES) expect([1, 2]).toContain(s.tier);
    expect(sourceById.get("prothom-alo")?.tier).toBe(1);
    expect(sourceById.get("samakal")?.tier).toBe(1);
  });

  it("uses http(s) probe URLs where present", () => {
    for (const s of SOURCES) {
      if (s.probeUrl) expect(s.probeUrl).toMatch(/^https?:\/\//);
      expect(s.website).toMatch(/^https?:\/\//);
    }
  });

  it("uses only known feed kinds", () => {
    const known = ["rss", "atom", "sitemap", "bing-news", "google-news"];
    for (const s of SOURCES) {
      if (s.feed) expect(known, s.id).toContain(s.feed.kind);
    }
  });

  it("derives the categorised shelf groups", () => {
    const titles = SHELF_GROUPS.map((g) => g.title);
    expect(titles).toEqual([
      "বাংলা দৈনিক ও অনলাইন",
      "ইংরেজি পত্রিকা",
      "টিভি ও নিউজ চ্যানেল",
      "ম্যাগাজিন",
      "আন্তর্জাতিক",
    ]);
    const shelved = new Set(SHELF_GROUPS.flatMap((g) => g.ids));
    for (const s of SOURCES) expect(shelved.has(s.id), s.id).toBe(true);
  });
});
