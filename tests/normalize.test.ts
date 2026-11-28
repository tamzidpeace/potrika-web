import { describe, expect, it } from "vitest";
import {
  cleanTitle,
  normaliseItem,
  pickImage,
  toSummary,
} from "../src/lib/normalize";
import type { RawFeedEntry, Source } from "../src/lib/types";

const src = (over: Partial<Source>): Source => ({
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

describe("cleanTitle", () => {
  it("strips trailing ' - Paper' suffixes", () => {
    expect(cleanTitle("ডেমো শিরোনাম - Demo Paper", "Demo Paper")).toBe(
      "ডেমো শিরোনাম",
    );
    expect(cleanTitle("বাজার খবর | Demo Paper", "Demo Paper")).toBe(
      "বাজার খবর",
    );
    expect(cleanTitle("রেট খবর – Demo Paper", "Demo Paper")).toBe("রেট খবর");
  });

  it("collapses whitespace and trims", () => {
    expect(cleanTitle("  এক   দুই  \n তিন  ")).toBe("এক দুই তিন");
  });

  it("keeps a title that has no suffix", () => {
    expect(cleanTitle("সাধারণ শিরোনাম", "Demo Paper")).toBe("সাধারণ শিরোনাম");
  });
});

describe("toSummary", () => {
  it("strips tags and entities", () => {
    expect(toSummary("<p>প্রথম &amp; দ্বিতীয়</p><b> শেষ</b>")).toBe(
      "প্রথম & দ্বিতীয় শেষ",
    );
  });

  it("cuts long Bangla text at a word boundary within 200 chars", () => {
    const long = "বাক্য। ".repeat(60); // 420 chars
    const out = toSummary(long);
    expect(out.length).toBeLessThanOrEqual(200);
    expect(out.endsWith("বাক্য।")).toBe(true); // no mid-word cut
  });

  it("returns plain text unchanged when short", () => {
    expect(toSummary("ছোট সারাংশ")).toBe("ছোট সারাংশ");
  });
});

describe("pickImage", () => {
  const raw = (imageCandidates: string[]): RawFeedEntry => ({
    title: "t",
    link: "https://demo-paper.example/a",
    publishedAt: null,
    summaryHtml: "",
    imageCandidates,
    position: 1,
  });

  it("picks the first http(s) candidate", () => {
    expect(
      pickImage(raw(["https://cdn.example/one.jpg", "https://cdn.example/two.jpg"])),
    ).toBe("https://cdn.example/one.jpg");
  });

  it("rejects data: and blob: urls", () => {
    expect(
      pickImage(raw(["data:image/png;base64,AAAA", "https://cdn.example/ok.jpg"])),
    ).toBe("https://cdn.example/ok.jpg");
    expect(pickImage(raw(["blob:https://x/y"]))).toBeNull();
  });

  it("returns null when no candidate qualifies", () => {
    expect(pickImage(raw([]))).toBeNull();
    expect(pickImage(raw(["/relative/path.jpg"]))).toBeNull();
  });
});

describe("normaliseItem", () => {
  const raw: RawFeedEntry = {
    title: "ডেমো শিরোনাম - Demo Paper",
    link: "https://demo-paper.example/a",
    publishedAt: "2026-11-28T03:00:00.000Z",
    summaryHtml: "<p>সংক্ষিপ্ত সারাংশ।</p>",
    imageCandidates: ["https://cdn.demo-paper.example/img/photo.jpg"],
    position: 2,
  };

  it("composes a FeedItem with cleaned title, summary, image and date", () => {
    const item = normaliseItem(src({}), raw, 2);
    expect(item.sourceId).toBe("demo-source");
    expect(item.title).toBe("ডেমো শিরোনাম");
    expect(item.summary).toBe("সংক্ষিপ্ত সারাংশ।");
    expect(item.image).toBe("https://cdn.demo-paper.example/img/photo.jpg");
    expect(item.publishedAt).toBe("2026-11-28T03:00:00.000Z");
    expect(item.dated).toBe(true);
    expect(item.position).toBe(2);
  });

  it("marks aggregator feeds as undated", () => {
    const bing = normaliseItem(
      src({ feed: { kind: "bing-news", url: "https://x/b" } }),
      { ...raw, publishedAt: "2026-11-28T03:00:00.000Z" },
      1,
    );
    expect(bing.dated).toBe(false);
    const gn = normaliseItem(
      src({ feed: { kind: "google-news", url: "https://x/g" } }),
      { ...raw, publishedAt: null },
      1,
    );
    expect(gn.dated).toBe(false);
  });

  it("marks missing dates as undated", () => {
    const item = normaliseItem(src({}), { ...raw, publishedAt: null }, 1);
    expect(item.dated).toBe(false);
    expect(item.publishedAt).toBeNull();
  });
});
