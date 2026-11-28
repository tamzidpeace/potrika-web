import { describe, expect, it } from "vitest";
import { dedupe, scoreItem, selectSections } from "../src/lib/rank";
import { assignTopic } from "../src/lib/topics";
import type { SnapshotItem, Source } from "../src/lib/types";

const NOW = new Date("2026-11-28T12:00:00Z");
const hoursAgo = (h: number) => new Date(NOW.getTime() - h * 3600_000).toISOString();

const src = (id: string, over: Partial<Source> = {}): Source => ({
  id,
  name: id,
  lang: "bn",
  region: "bd",
  kind: "daily",
  tier: 1,
  website: `https://${id}.example/`,
  hosts: [`${id}.example`],
  reader: "full",
  ...over,
});

const item = (id: string, over: Partial<SnapshotItem> = {}): SnapshotItem => ({
  id,
  src: "a",
  // a unique 4+-char token per id so dedupe never merges distinct fixtures
  title: `শিরোনাম খবর${id}`,
  link: `https://a.example/${id}`,
  time: hoursAgo(1),
  summary: "সারাংশ",
  image: null,
  topic: "national",
  lang: "bn",
  position: 1,
  ...over,
});

describe("scoreItem", () => {
  it("gives a flagship 2h-old rank-1 full item exactly 1.0", () => {
    const s = scoreItem(item("x", { time: hoursAgo(2), position: 1 }), src("a"), NOW);
    expect(s).toBeCloseTo(1.0, 5);
  });

  it("interpolates freshness between 2h (1.0) and 24h (0.35)", () => {
    const fresh = scoreItem(item("x", { time: hoursAgo(8), position: 1 }), src("a"), NOW);
    const old = scoreItem(item("x", { time: hoursAgo(24), position: 1 }), src("a"), NOW);
    const older = scoreItem(item("x", { time: hoursAgo(40), position: 1 }), src("a"), NOW);
    expect(fresh).toBeCloseTo(1.0 * 0.8227, 3);
    expect(old).toBeCloseTo(0.35, 3);
    expect(older).toBeCloseTo(0.35, 3); // floor
  });

  it("gives undated aggregator items the undated + external penalty", () => {
    const aggSrc = src("agg", {
      reader: "external",
      feed: { kind: "bing-news", url: "https://bing/x" },
    });
    const s = scoreItem(item("x", { time: null, position: 5 }), aggSrc, NOW);
    // tierWeight(1.0) * freshness(0.6) * position(0.85) * readerBonus(0.6)
    expect(s).toBeCloseTo(0.6 * 0.85 * 0.6, 5);
  });

  it("uses position bands 1-3 / 4-8 / 9+ and tier weight", () => {
    const rank1 = scoreItem(item("x", { time: hoursAgo(2), position: 1 }), src("a"), NOW);
    const rank5 = scoreItem(item("x", { time: hoursAgo(2), position: 5 }), src("a"), NOW);
    const rank9 = scoreItem(item("x", { time: hoursAgo(2), position: 9 }), src("a"), NOW);
    const minor = scoreItem(item("x", { time: hoursAgo(2), position: 1 }), src("a", { tier: 2 }), NOW);
    expect(rank5).toBeCloseTo(0.85, 5);
    expect(rank9).toBeCloseTo(0.7, 5);
    expect(minor).toBeCloseTo(0.6, 5);
  });
});

describe("assignTopic", () => {
  it("matches the economy lexicon in Bangla", () => {
    expect(assignTopic("ডলারের রেট নিয়ে ডিসেম্বরেই নতুন নির্দেশনা", src("a"))).toBe("economy");
  });

  it("matches sports in Bangla", () => {
    expect(assignTopic("টি-টোয়েন্টি সিরিজের দ্বিতীয় ম্যাচেও জয়ী বাংলাদেশ", src("a"))).toBe("sports");
  });

  it("matches the English lexicon by language", () => {
    expect(assignTopic("Economy grows 5.8pc in first quarter", src("a", { lang: "en" }))).toBe("economy");
  });

  it("tags international sources and Bangla services as world", () => {
    expect(assignTopic("যেকোনো শিরোনাম", src("bbc-bangla"))).toBe("world");
    expect(assignTopic("Any headline", src("cnn", { region: "intl", kind: "international" }))).toBe("world");
  });

  it("leaves unmatched items general", () => {
    expect(assignTopic("এলোমেলো কথা", src("a"))).toBe("general");
  });
});

describe("dedupe", () => {
  it("merges near-identical titles within one language, best copy kept first", () => {
    const a = item("keep", { title: "শীতের শুরুতেই রাজধানীর বাতাসে দূষণ চরমে" });
    const b = item("lose", {
      title: "শীতের শুরুতেই রাজধানীর বাতাসে দূষণ চরমে!",
      src: "b",
    });
    const { kept, dupes } = dedupe([a, b]);
    expect(kept.map((k) => k.id)).toEqual(["keep"]);
    expect(dupes["keep"]).toEqual(["lose"]);
  });

  it("never merges across languages", () => {
    const bn = item("bn", { title: "Economy grows 5.8pc in first quarter", lang: "bn" });
    const en = item("en", { title: "Economy grows 5.8pc in first quarter", lang: "en" });
    const { kept } = dedupe([bn, en]);
    expect(kept).toHaveLength(2);
  });

  it("keeps different stories separate", () => {
    const a = item("a", { title: "রাজধানীর বাতাসে দূষণ চরমে" });
    const b = item("b", { title: "পদ্মা সেতুর রাজস্বে নতুন রেকর্ড" });
    const { kept } = dedupe([a, b]);
    expect(kept).toHaveLength(2);
  });
});

describe("selectSections", () => {
  const byId = new Map([
    ["a", src("a")],
    ["b", src("b")],
    ["c", src("c")],
    ["agg", src("agg", { reader: "external", feed: { kind: "bing-news", url: "https://bing/x" } })],
    ["en1", src("en1", { lang: "en" })],
  ]);

  const many = (n: number, sourceId = "a", prefix = "s") =>
    Array.from({ length: n }, (_, k) =>
      item(`${prefix}${sourceId}${k}`, {
        src: sourceId,
        time: hoursAgo(1 + k * 0.01),
        position: 1,
      }),
    );

  it("keeps aggregators out of the rail", () => {
    const items = [...many(4, "a"), ...many(2, "agg")];
    const secs = selectSections(items, byId, NOW);
    expect(secs.rail.length).toBeGreaterThan(0);
    for (const id of secs.rail) {
      expect(byId.get(items.find((i) => i.id === id)!.src)?.feed?.kind).not.toBe("bing-news");
    }
  });

  it("caps one paper at 3 of the first 12 slots and 5 on the whole page", () => {
    const items = [...many(10, "a"), ...many(10, "b", "t"), ...many(10, "c", "u")];
    const secs = selectSections(items, byId, NOW);
    const page = [...secs.rail, ...secs.latest];
    const count = (sid: string, ids: string[]) =>
      ids.filter((id) => items.find((i) => i.id === id)?.src === sid).length;
    const first12 = page.slice(0, 12);
    expect(count("a", first12)).toBeLessThanOrEqual(3);
    expect(count("a", page)).toBeLessThanOrEqual(5);
  });

  it("returns latest with at most 18 and rail with at most 8", () => {
    const items = [...many(10, "a"), ...many(10, "b", "t"), ...many(10, "c", "u")];
    const secs = selectSections(items, byId, NOW);
    expect(secs.rail.length).toBeLessThanOrEqual(8);
    expect(secs.latest.length).toBeLessThanOrEqual(18);
  });

  it("groups the latest ids by category and pools world/english/favourites", () => {
    // realistic data: many distinct sources so the per-paper caps don't starve
    // the sections (a real snapshot has ~200 items across ~60 papers)
    const cycle: SnapshotItem["topic"][] = [
      "national", "economy", "sports", "tech", "world", "general",
    ];
    const items: SnapshotItem[] = [];
    const byId2 = new Map<string, Source>();
    for (let k = 0; k < 24; k += 1) {
      const sid = `p${k}`;
      byId2.set(sid, src(sid));
      items.push(
        item(`i${k}`, {
          src: sid,
          topic: cycle[k % 6],
          lang: k === 5 ? "en" : "bn",
          time: hoursAgo(1 + k * 0.01),
        }),
      );
    }
    const secs = selectSections(items, byId2, NOW);
    expect(secs.byCategory.economy.length).toBeGreaterThan(0);
    expect(secs.byCategory.sports.length).toBeGreaterThan(0);
    for (const id of secs.world) {
      expect(items.find((i) => i.id === id)?.topic).toBe("world");
    }
    expect(secs.english).toEqual(["i5"]); // the only en item
    // no default-favourite paper in this fixture -> empty pool
    expect(secs.favourites).toEqual([]);
  });

  it("exposes merged duplicate ids", () => {
    const a = item("dup-a", { title: "গবেষণায় বাংলাদেশের জেলে ধরা পড়ছে ১২ নতুন মাছের প্রজাতি" });
    const b = item("dup-b", {
      title: "গবেষণায় বাংলাদেশের জেলে ধরা পড়ছে ১২ নতুন মাছের প্রজাতি!",
      src: "b",
    });
    const secs = selectSections([a, b], byId, NOW);
    expect(secs.dupes["dup-a"]).toEqual(["dup-b"]);
    const all = [...secs.rail, ...secs.latest, ...secs.world, ...secs.english, ...secs.favourites];
    expect(all).not.toContain("dup-b");
  });
});
