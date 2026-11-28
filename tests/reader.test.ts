// Task 14 — reader library: URL allow-listing, full/extract resolution with
// redirect-host re-checking, section ordering, neighbours, related picks.
import { afterEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  neighbours,
  related,
  resolveArticle,
  sectionOrderFor,
  validateReaderUrl,
} from "../src/lib/reader";
import { itemIdFor } from "../src/lib/snapshot";
import { OVERRIDES, type Override } from "../data/extract-overrides";
import type { Snapshot, Source } from "../src/lib/types";

const fixture = (name: string) =>
  readFileSync(join("tests", "fixtures", "articles", name), "utf8");

const makeSource = (over: Partial<Source>): Source => ({
  id: "test-extract",
  name: "Test Extract",
  lang: "bn",
  region: "bd",
  kind: "online",
  tier: 2,
  website: "https://test-extract.example",
  hosts: ["test-extract.example"],
  reader: "extract",
  ...over,
});

const htmlResponse = (body: string, status = 200): Response =>
  new Response(body, { status, headers: { "content-type": "text/html" } });

const noFetch = vi.fn<typeof fetch>();
const fetchOnce = (body: string) =>
  vi.fn<typeof fetch>().mockImplementation(async () => htmlResponse(body));

afterEach(() => {
  delete OVERRIDES["test-extract"];
  delete OVERRIDES["wrap-extract"];
  vi.restoreAllMocks();
});

describe("validateReaderUrl", () => {
  it("rejects non-http protocols and hosts outside the allowlist", () => {
    const src = makeSource({});
    expect(validateReaderUrl(src, "javascript:alert(1)")).toBeNull();
    expect(validateReaderUrl(src, "data:text/html,hi")).toBeNull();
    expect(validateReaderUrl(src, "https://evil.example/story")).toBeNull();
    expect(validateReaderUrl(src, "not a url")).toBeNull();
  });

  it("allows exact allowlisted hosts and their subdomains", () => {
    const src = makeSource({});
    expect(validateReaderUrl(src, "https://test-extract.example/story/1")?.hostname).toBe(
      "test-extract.example",
    );
    expect(
      validateReaderUrl(src, "https://en.test-extract.example/story")?.hostname,
    ).toBe("en.test-extract.example");
    expect(validateReaderUrl(src, "http://test-extract.com/story")).toBeNull();
  });
});

describe("resolveArticle — full tier", () => {
  const fullSource = makeSource({ id: "test-full", hosts: ["full.example"], reader: "full" });

  it("returns the stored sanitised html without fetching when u is a snapshot item", async () => {
    const u = "https://full.example/story/1";
    const stored = "<p>সম্পূর্ণ প্রতিবেদনের স্যানিটাইজড এইচটিএমএল</p>";
    const loadFull = (id: string) => (id === itemIdFor("test-full", u) ? stored : undefined);
    const out = await resolveArticle(fullSource, u, loadFull, noFetch);
    expect(out.kind).toBe("article");
    if (out.kind === "article") expect(out.html).toBe(stored);
    expect(noFetch).not.toHaveBeenCalled();
  });

  it("falls back to summary when u matches no snapshot item", async () => {
    const out = await resolveArticle(fullSource, "https://full.example/unknown", () => undefined, noFetch);
    expect(out.kind).toBe("summary");
    expect(noFetch).not.toHaveBeenCalled();
  });
});

describe("resolveArticle — extract tier", () => {
  it("extracts a fixture page ≥250 chars with nav/ad remnants removed", async () => {
    const fetchMock = fetchOnce(fixture("good-article.html"));
    const out = await resolveArticle(
      makeSource({}),
      "https://test-extract.example/news/2026/story-1",
      () => undefined,
      fetchMock,
    );
    expect(out.kind).toBe("article");
    if (out.kind !== "article") return;
    const text = out.html.replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();
    expect(text.length).toBeGreaterThanOrEqual(250);
    expect(out.html).not.toContain("বিজ্ঞাপন-ব্যানার");
    expect(out.html).not.toContain("শেয়ার করুন");
    expect(out.html).not.toContain("মেনু লিংক");
    expect(out.html).toContain("প্রথম অনুচ্ছেদ");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("honours the per-site override content selector", async () => {
    OVERRIDES["test-extract"] = { content: "#article-body" } satisfies Override;
    const fetchMock = fetchOnce(fixture("wrapper-article.html"));
    const out = await resolveArticle(
      makeSource({}),
      "https://test-extract.example/wrap/1",
      () => undefined,
      fetchMock,
    );
    expect(out.kind).toBe("article");
    if (out.kind !== "article") return;
    expect(out.html).toContain("আসল প্রতিবেদন");
    expect(out.html).not.toContain("নিরীহ-কিন্তু-বাইরের");
  });

  it("returns summary when a redirect escapes the host allowlist, without fetching the escaped URL", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockImplementation(
        async () =>
          new Response(null, {
            status: 302,
            headers: { location: "https://other.example/story" },
          }),
      );
    const out = await resolveArticle(
      makeSource({}),
      "https://test-extract.example/go/1",
      () => undefined,
      fetchMock,
    );
    expect(out.kind).toBe("summary");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("returns summary for pages under 250 chars", async () => {
    const out = await resolveArticle(
      makeSource({}),
      "https://test-extract.example/short",
      () => undefined,
      fetchOnce(fixture("short-article.html")),
    );
    expect(out.kind).toBe("summary");
  });

  it("returns summary when the network fails", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockRejectedValue(new Error("boom"));
    const out = await resolveArticle(
      makeSource({}),
      "https://test-extract.example/fail",
      () => undefined,
      fetchMock,
    );
    expect(out.kind).toBe("summary");
  });
});

describe("sectionOrderFor", () => {
  const snapshot = {
    generatedAt: "",
    items: {
      w1: { id: "w1", topic: "world" },
      s1: { id: "s1", topic: "sports" },
      both: { id: "both", topic: "world" },
    },
    rail: [],
    latest: ["a", "b", "both"],
    world: ["w1", "both"],
    english: [],
    favourites: [],
    byCategory: {
      national: [],
      economy: [],
      sports: ["s1"],
      world: [],
      tech: [],
      general: [],
    },
    dupes: {},
  } as unknown as Snapshot;

  it("returns the section containing the item", () => {
    expect(sectionOrderFor("w1", snapshot)).toEqual(["w1", "both"]);
    expect(sectionOrderFor("a", snapshot)).toEqual(["a", "b", "both"]);
    expect(sectionOrderFor("s1", snapshot)).toEqual(["s1"]);
  });

  it("prefers the earlier section (latest beats world) and falls back to latest", () => {
    expect(sectionOrderFor("both", snapshot)).toEqual(["a", "b", "both"]);
    expect(sectionOrderFor("zz", snapshot)).toEqual(["a", "b", "both"]);
  });
});

describe("neighbours", () => {
  it("walks snapshot order with nulls at both ends", () => {
    expect(neighbours("a", ["a", "b", "c"])).toEqual({ prev: null, next: "b" });
    expect(neighbours("b", ["a", "b", "c"])).toEqual({ prev: "a", next: "c" });
    expect(neighbours("c", ["a", "b", "c"])).toEqual({ prev: "b", next: null });
    expect(neighbours("zz", ["a", "b", "c"])).toEqual({ prev: null, next: null });
  });
});

describe("related", () => {
  const mk = (id: string, topic: string, src: string) =>
    ({ id, topic, src }) as never;

  it("picks topic-matches first, then same-source, excluding self, capped at 4", () => {
    const self = mk("1", "sports", "test");
    const pool = [
      mk("2", "sports", "other"),
      mk("3", "sports", "test"),
      mk("4", "national", "test"),
      mk("5", "economy", "test"),
      mk("6", "sports", "other2"),
    ];
    const out = related(self, [self, ...pool]);
    expect(out.map((i) => i.id)).toEqual(["2", "3", "6", "4"]);
    expect(out.every((i) => i.id !== "1")).toBe(true);
  });
});
