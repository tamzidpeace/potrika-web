import { describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { fetchFeed, FeedError } from "../src/lib/feed";
import type { Source } from "../src/lib/types";

const FIX = (name: string) =>
  readFileSync(
    fileURLToPath(new URL(`./fixtures/feeds/${name}`, import.meta.url)),
    "utf8",
  );

const baseSource = (over: Partial<Source>): Source => ({
  id: "demo-source",
  name: "Demo Paper",
  lang: "bn",
  region: "bd",
  kind: "daily",
  tier: 2,
  website: "https://demo-paper.example/",
  hosts: ["demo-paper.example"],
  reader: "external",
  ...over,
});

function res(body: string, status = 200) {
  return new Response(body, { status });
}

describe("fetchFeed", () => {
  it("parses a minimal rss feed into ordered entries", async () => {
    const src = baseSource({ feed: { kind: "rss", url: "https://x/rss" } });
    const items = await fetchFeed(src, {
      fetchImpl: (async () => res(FIX("rss-minimal.xml"))) as typeof fetch,
    });
    expect(items).toHaveLength(2);
    expect(items[0].title).toBe("প্রথম ডেমো শিরোনাম");
    expect(items[0].link).toBe("https://demo-paper.example/a");
    expect(items[0].position).toBe(1);
    expect(items[1].position).toBe(2);
  });

  it("keeps article html, enclosure image and date from a full rss feed", async () => {
    const src = baseSource({ feed: { kind: "rss", url: "https://x/rss" } });
    const items = await fetchFeed(src, {
      fetchImpl: (async () => res(FIX("rss-full.xml"))) as typeof fetch,
    });
    expect(items[0].summaryHtml).toContain("পুরো ডেমো প্রতিবেদনের");
    expect(items[0].imageCandidates).toContain(
      "https://cdn.demo-paper.example/img/photo.jpg",
    );
    expect(items[0].publishedAt).toBe("2026-11-28T03:00:00.000Z");
    // media:content candidate on the second item
    expect(items[1].imageCandidates).toContain(
      "https://cdn.demo-paper.example/img/media.jpg",
    );
    // undated item
    expect(items[2].publishedAt).toBeNull();
  });

  it("parses an atom feed", async () => {
    const src = baseSource({
      id: "demo-wire",
      feed: { kind: "atom", url: "https://x/atom" },
    });
    const items = await fetchFeed(src, {
      fetchImpl: (async () => res(FIX("atom-basic.xml"))) as typeof fetch,
    });
    expect(items).toHaveLength(1);
    expect(items[0].title).toBe("অ্যাটম ডেমো খবর");
    expect(items[0].link).toBe("https://demo-wire.example/entry-1");
  });

  it("parses a news sitemap", async () => {
    const src = baseSource({
      feed: { kind: "sitemap", url: "https://x/news-sitemap.xml" },
    });
    const items = await fetchFeed(src, {
      fetchImpl: (async () => res(FIX("news-sitemap.xml"))) as typeof fetch,
    });
    expect(items).toHaveLength(2);
    expect(items[0].title).toBe("সাইটম্যাপ ডেমো শিরোনাম ক");
    expect(items[0].link).toBe("https://demo-sitemap.example/bangladesh/item-a");
    expect(items[0].publishedAt).toBe("2026-11-28T02:00:00.000Z");
  });

  it("resolves the publisher url out of bing-news links", async () => {
    const src = baseSource({
      name: "Demo Blocked",
      feed: { kind: "bing-news", url: "https://x/bing" },
    });
    const items = await fetchFeed(src, {
      fetchImpl: (async () => res(FIX("bing-news.xml"))) as typeof fetch,
    });
    expect(items[0].link).toBe("https://www.demo-blocked.example/article-1");
    expect(items[1].link).toBe("https://www.demo-blocked.example/article-2");
  });

  it("parses google-news items with the interstitial link kept", async () => {
    const src = baseSource({ feed: { kind: "google-news", url: "https://x/gn" } });
    const items = await fetchFeed(src, {
      fetchImpl: (async () => res(FIX("google-news.xml"))) as typeof fetch,
    });
    expect(items).toHaveLength(1);
    expect(items[0].link).toContain("news.google.com/rss/articles/");
  });

  it("drops items whose link is not http(s)", async () => {
    // publisher content is hostile (spec §4): a compromised feed must not be
    // able to ship javascript:/data: links into the statically rendered page
    const src = baseSource({ feed: { kind: "rss", url: "https://x/rss" } });
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>Demo Paper</title>
    <link>https://demo-paper.example/</link>
    <description>demo</description>
    <item><title>ভালো শিরোনাম</title><link>https://demo-paper.example/ok</link></item>
    <item><title>দুষ্ট শিরোনাম</title><link>javascript:alert(1)</link></item>
    <item><title>আরেকটি শিরোনাম</title><link>https://demo-paper.example/second</link></item>
  </channel>
</rss>`;
    const items = await fetchFeed(src, {
      fetchImpl: (async () => res(xml)) as typeof fetch,
    });
    expect(items.map((i) => i.link)).toEqual([
      "https://demo-paper.example/ok",
      "https://demo-paper.example/second",
    ]);
    expect(items.map((i) => i.position)).toEqual([1, 2]);
  });

  it("throws FeedError on garbage html (challenge pages included)", async () => {
    const src = baseSource({ feed: { kind: "rss", url: "https://x/rss" } });
    await expect(
      fetchFeed(src, {
        fetchImpl: (async () => res(FIX("garbage.html"))) as typeof fetch,
      }),
    ).rejects.toBeInstanceOf(FeedError);
  });

  it("throws FeedError on a non-2xx response", async () => {
    const src = baseSource({ feed: { kind: "rss", url: "https://x/rss" } });
    await expect(
      fetchFeed(src, { fetchImpl: (async () => res("nope", 500)) as typeof fetch }),
    ).rejects.toBeInstanceOf(FeedError);
  });

  it("throws FeedError when the fetch takes longer than the timeout", async () => {
    const src = baseSource({ feed: { kind: "rss", url: "https://x/rss" } });
    // a fetch that never settles but honours the abort signal
    const never = ((_url: unknown, init?: RequestInit) =>
      new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () =>
          reject(new Error("The operation was aborted")),
        );
      })) as unknown as typeof fetch;
    await expect(
      fetchFeed(src, { timeoutMs: 50, fetchImpl: never }),
    ).rejects.toBeInstanceOf(FeedError);
  });
});
