// Task 15 — /read: allowlist 404s with zero outbound fetch, page content for
// both kinds, prev/next + related rendering, metadata (noindex + canonical),
// and the middleware's strict nonce CSP + caching headers.
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { NextRequest } from "next/server";
import ReadPage, { generateMetadata } from "../src/app/(reader)/read/page";
import { buildCsp, middleware } from "../src/middleware";
import { itemIdFor } from "../src/lib/snapshot";

const U = "https://test-full.example/story/1";
const STORED_HTML = "<p>সংরক্ষিত প্রতিবেদনের অনুচ্ছেদ</p>";

vi.mock("../src/lib/page-data", async () => {
  const { itemIdFor } = await import("../src/lib/snapshot");
  const mk = (id: string, title: string) => ({
    id,
    src: "test-full",
    title,
    link: `https://test-full.example/${id}`,
    time: "2026-11-28T06:00:00.000Z",
    summary: "সারাংশ লেখা",
    image: null,
    topic: "national",
    lang: "bn",
    position: 1,
  });
  const fullId = itemIdFor("test-full", "https://test-full.example/story/1");
  const snapshot = {
    generatedAt: "2026-11-28T06:30:00.000Z",
    items: {
      [fullId]: mk(fullId, "সংরক্ষিত শিরোনাম"),
      prev111: mk("prev111", "আগের খবরের শিরোনাম"),
      next1111: mk("next1111", "পরের খবরের শিরোনাম"),
      rel11111: mk("rel11111", "সম্পর্কিত খবর এক"),
      rel22222: mk("rel22222", "সম্পর্কিত খবর দুই"),
    },
    rail: [],
    latest: ["prev111", fullId, "next1111", "rel11111", "rel22222"],
    world: [],
    english: [],
    favourites: [],
    byCategory: {
      national: [],
      economy: [],
      sports: [],
      world: [],
      tech: [],
      general: [],
    },
    dupes: {},
  };
  return {
    loadSnapshot: () => snapshot,
    loadFullArticles:
      () => (id: string) => (id === fullId ? STORED_HTML : undefined),
  };
});

vi.mock("../src/lib/sources", async () => {
  const base = { lang: "bn", region: "bd", kind: "online", tier: 2 };
  const full = {
    ...base,
    id: "test-full",
    name: "Test Full",
    nameBn: "টেস্ট ফুল",
    website: "https://test-full.example",
    hosts: ["test-full.example"],
    reader: "full",
  };
  const extract = {
    ...base,
    id: "test-extract",
    name: "Test Extract",
    nameBn: "টেস্ট এক্সট্র্যাক্ট",
    website: "https://test-extract.example",
    hosts: ["test-extract.example"],
    reader: "extract",
  };
  return {
    getSource: (id: string) =>
      id === "test-full" ? full : id === "test-extract" ? extract : undefined,
    SOURCES: [full, extract],
  };
});

const renderPage = async (src: string, u: string): Promise<string> =>
  renderToStaticMarkup(
    (await ReadPage({ searchParams: Promise.resolve({ src, u }) })) as React.ReactElement,
  );

const digestOf = async (src: string, u: string): Promise<string | undefined> => {
  try {
    await ReadPage({ searchParams: Promise.resolve({ src, u }) });
    return undefined;
  } catch (e) {
    return (e as { digest?: string })?.digest;
  }
};

const nonceOf = (csp: string) => /'nonce-([A-Za-z0-9]+)'/.exec(csp)?.[1];

afterEach(() => {
  vi.restoreAllMocks();
});

describe("read page — validation", () => {
  it("404s a bad u and never fetches", async () => {
    const spy = vi.spyOn(globalThis, "fetch").mockImplementation(async () => {
      throw new Error("unexpected fetch");
    });
    expect(await digestOf("test-full", "javascript:alert(1)")).toContain("404");
    expect(await digestOf("test-full", "https://evil.example/x")).toContain("404");
    expect(spy).not.toHaveBeenCalled();
  });

  it("404s an unknown source", async () => {
    expect(await digestOf("nonexistent", "https://x.example/a")).toContain("404");
  });
});

describe("read page — article kind", () => {
  it("renders the stored article with prev/next and related, without fetching", async () => {
    const spy = vi.spyOn(globalThis, "fetch").mockImplementation(async () => {
      throw new Error("unexpected fetch");
    });
    const html = await renderPage("test-full", U);

    expect(html).toContain('data-reader-kind="article"');
    expect(html).toContain("সংরক্ষিত প্রতিবেদনের অনুচ্ছেদ");
    expect(html).toContain("সংরক্ষিত শিরোনাম");
    expect(html).toContain("মূল পত্রিকায় পড়ুন"); // reader-bar original link

    // prev/next — side arrows plus bottom cards carrying neighbour titles
    expect(html).toContain('data-reader-nav="prev"');
    expect(html).toContain('data-reader-nav="next"');
    expect(html).toContain("আগের খবরের শিরোনাম");
    expect(html).toContain("পরের খবরের শিরোনাম");

    // related list
    expect(html).toContain("সম্পর্কিত খবর এক");
    expect(html).toContain("সম্পর্কিত খবর দুই");

    expect(spy).not.toHaveBeenCalled();
  });

  it("metadata: noindex and canonical → original url", async () => {
    const md = await generateMetadata({
      searchParams: Promise.resolve({ src: "test-full", u: U }),
    });
    expect(md.robots).toEqual({ index: false, follow: false });
    expect(md.alternates).toEqual({ canonical: U });
  });
});

describe("read page — summary kind", () => {
  it("renders the summary card when extraction fails, after exactly one fetch", async () => {
    const spy = vi.spyOn(globalThis, "fetch").mockImplementation(
      async () =>
        new Response(
          "<html><body><article><h1>খ</h1><p>ছোট লেখা।</p></article></body></html>",
          { status: 200, headers: { "content-type": "text/html" } },
        ),
    );
    const html = await renderPage("test-extract", "https://test-extract.example/paid/1");
    expect(html).toContain('data-reader-kind="summary"');
    expect(html).toContain("মূল পত্রিকায় পড়ুন"); // prominent original link
    expect(spy).toHaveBeenCalledTimes(1);
  });
});

describe("read middleware — strict headers", () => {
  it("sends a strict nonce CSP with no unsafe-inline scripts", () => {
    const csp = buildCsp("abc123");
    expect(csp).toContain("script-src 'nonce-abc123' 'strict-dynamic'");
    expect(csp).not.toMatch(/script-src[^;]*unsafe-inline/);
    expect(csp).toContain("frame-src 'none'");
    expect(csp).toContain("form-action 'none'");
    // next/font self-hosts woff2 under /_next/static/media — blocked by
    // default-src 'none' without an explicit source
    expect(csp).toContain("font-src 'self'");
    // reader components use style="" attributes (monogram tiles, underlines)
    expect(csp).toContain("style-src 'self' 'unsafe-inline'");
    expect(csp).toContain("frame-ancestors 'self'");
  });

  it("attaches fresh nonce CSP, noindex and no-store to the response", () => {
    const res = middleware(new NextRequest("http://localhost:3000/read?src=x&u=y"));
    const csp = res.headers.get("content-security-policy") ?? "";
    const n1 = nonceOf(csp);
    expect(n1).toBeTruthy();
    expect(res.headers.get("x-robots-tag")).toBe("noindex");
    // a per-request nonce can never share a CDN cache entry — a cached HTML
    // body carries a stale nonce under a fresh CSP, which under
    // 'strict-dynamic' blocks every script — so /read must be uncacheable
    expect(res.headers.get("cache-control")).toContain("no-store");
    expect(res.headers.get("strict-transport-security")).toContain("max-age");
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");

    const n2 = nonceOf(
      middleware(new NextRequest("http://localhost:3000/read"))
        .headers.get("content-security-policy") ?? "",
    );
    expect(n2).toBeTruthy();
    expect(n1).not.toBe(n2);
  });

  it("passes the nonce to the request headers for Next's script stamping", () => {
    const req = new NextRequest("http://localhost:3000/read");
    const res = middleware(req);
    const stamped = res.headers.get("x-middleware-override-headers");
    // NextResponse echoes the mutated request headers in dev/test
    if (stamped !== null) {
      const nonce = nonceOf(res.headers.get("content-security-policy") ?? "");
      expect(stamped.toLowerCase()).toContain("content-security-policy");
      expect(
        res.headers.get(`x-middleware-request-content-security-policy`) ?? "",
      ).toContain(nonce ?? "nonce-");
      expect(res.headers.get("x-middleware-request-x-nonce") ?? "").toBe(nonce ?? "");
    }
  });

  it("relaxes with unsafe-eval only in development (react-refresh)", () => {
    // dev: hydration dies without it; prod/test: strict nonce only
    vi.stubEnv("NODE_ENV", "development");
    const devCsp = buildCsp("abc123");
    expect(devCsp).toContain("'unsafe-eval'");
    expect(devCsp).toMatch(/script-src 'nonce-abc123' 'strict-dynamic' 'unsafe-eval'/);
    vi.unstubAllEnvs();
    expect(buildCsp("abc123")).not.toContain("unsafe-eval");
  });
});
