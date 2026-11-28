import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { buildSnapshot, itemIdFor } from "../src/lib/snapshot";
import type { Source } from "../src/lib/types";

const FIX = (name: string) =>
  readFileSync(
    fileURLToPath(new URL(`./fixtures/feeds/${name}`, import.meta.url)),
    "utf8",
  );

const now = new Date("2026-11-28T12:00:00Z");

const src = (over: Partial<Source>): Source => ({
  id: "demo-source",
  name: "Demo Paper",
  lang: "bn",
  region: "bd",
  kind: "daily",
  tier: 1,
  website: "https://demo-paper.example/",
  hosts: ["demo-paper.example"],
  reader: "full",
  feed: { kind: "rss", url: "https://demo-paper.example/feed" },
  ...over,
});

const fixtureFetcher = (map: Record<string, string>) =>
  (async (input: RequestInfo | URL) => {
    const url = String(input);
    const body = map[url];
    if (!body) throw new Error("unexpected fetch " + url);
    return new Response(body, { status: 200 });
  }) as unknown as typeof fetch;

const good = src({ id: "good", name: "Good Paper" });
const full = src({ id: "fullsrc", reader: "full" });
const bad = src({ id: "bad", name: "Bad Paper", feed: { kind: "rss", url: "https://bad.example/feed" } });
const undated = src({ id: "aggregator", name: "Agg", reader: "external", feed: { kind: "google-news", url: "https://gn/x" } });

const fetchImpl = fixtureFetcher({
  "https://demo-paper.example/feed": FIX("rss-full.xml"),
  "https://bad.example/feed": FIX("garbage.html"),
  "https://gn/x": FIX("google-news.xml"),
});

describe("buildSnapshot", () => {
  it("records a failing feed and keeps the good sources", async () => {
    const { snapshot, meta, full: fullArticles } = await buildSnapshot(
      [good, full, bad, undated],
      { fetchImpl, now },
    );
    expect(meta.feeds["bad"].ok).toBe(false);
    expect(meta.feeds["bad"].error).toBeDefined();
    expect(meta.feeds["good"].ok).toBe(true);
    expect(meta.feeds["fullsrc"].ok).toBe(true);
    expect(Object.keys(snapshot.items).length).toBeGreaterThan(0);
    expect(meta.generatedAt).toBe(now.toISOString());
  });

  it("sanitises full-source article html into the full artefact", async () => {
    const { full: fullArticles } = await buildSnapshot(
      [full],
      { fetchImpl, now },
    );
    const art = fullArticles["fullsrc"];
    expect(art).toBeDefined();
    const html = Object.values(art).join("");
    expect(html).toContain("পুরো ডেমো প্রতিবেদনের");
    expect(html).not.toContain("<script");
    expect(html).not.toContain("onerror");
  });

  it("respects the snapshot invariants", async () => {
    const { snapshot } = await buildSnapshot(
      [good, full, undated],
      { fetchImpl, now },
    );
    for (const it of Object.values(snapshot.items)) {
      expect(it.summary.length).toBeLessThanOrEqual(200);
      expect(it.id).toMatch(/^[0-9a-f]{12}$/);
    }
    for (const section of [
      snapshot.rail, snapshot.latest, snapshot.world, snapshot.english, snapshot.favourites,
    ]) {
      for (const id of section) expect(snapshot.items[id], id).toBeDefined();
    }
    // rail never carries aggregator items
    for (const id of snapshot.rail) {
      expect(snapshot.items[id].src).not.toBe("aggregator");
    }
    expect(snapshot.byCategory).toHaveProperty("national");
  });

  it("deduplicates identical stories across sources", async () => {
    const a = src({ id: "a1", name: "A1" });
    const b = src({ id: "a2", name: "A2", hosts: ["a2.example"] });
    // both feeds are the same fixture -> same titles -> near-identical stories
    const fetchSame = fixtureFetcher({
      "https://demo-paper.example/feed": FIX("rss-minimal.xml"),
      "https://a2.example/feed": FIX("rss-minimal.xml"),
    });
    const { snapshot } = await buildSnapshot(
      [
        a,
        { ...b, feed: { kind: "rss", url: "https://a2.example/feed" } },
      ],
      { fetchImpl: fetchSame, now },
    );
    expect(Object.values(snapshot.dupes).flat().length).toBeGreaterThan(0);
  });

  it("hashes ids from the normalized link so /read lookups hit", async () => {
    // the reader hashes new URL(u).href (lowercased host, default port
    // dropped, path percent-encoded); ids must be built from the same shape
    const quirky = src({
      id: "quirky",
      feed: { kind: "rss", url: "https://quirky.example/feed" },
    });
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>Quirky Paper</title>
    <link>https://quirky.example/</link>
    <description>demo</description>
    <item><title>কুইর্কি শিরোনাম এক</title><link>https://QUIRKY.Example.com:443/story/ক</link><description>পুরো কুইর্কি প্রতিবেদনের লেখা</description><pubDate>Sat, 28 Nov 2026 10:00:00 GMT</pubDate></item>
  </channel>
</rss>`;
    const { snapshot, full: fullArticles } = await buildSnapshot([quirky], {
      fetchImpl: fixtureFetcher({ "https://quirky.example/feed": xml }),
      now,
    });
    const raw = "https://QUIRKY.Example.com:443/story/ক";
    const expected = itemIdFor("quirky", new URL(raw).href);
    expect(snapshot.items[expected]).toBeDefined();
    // the stored link stays raw — readerHref carries it back into /read
    expect(snapshot.items[expected].link).toBe(raw);
    expect(fullArticles["quirky"][expected]).toBeDefined();
  });
});
