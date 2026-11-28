// Task 19 — per-site override loop: every extract source with committed
// fixtures must appear in OVERRIDES (validated against its fixtures) or be
// honestly listed in EXEMPT (an external-tier candidate for U15 review).
// No vacuous passes: the fixture-dir coverage assertion fails when a source
// is missing from both.
import { describe, expect, it } from "vitest";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { resolveArticle } from "../src/lib/reader";
import { EXEMPT, OVERRIDES } from "../data/extract-overrides";
import { getSource } from "../src/lib/sources";

const FIX = "tests/fixtures/articles";

interface FixtureMeta {
  file: string;
  url: string;
  titleMarker: string;
  navMarkers: string[];
}

const fixtureDirs = readdirSync(FIX).filter((d) =>
  existsSync(join(FIX, d, "manifest.json")),
);

const loadManifest = (id: string): { fixtures: FixtureMeta[] } =>
  JSON.parse(readFileSync(join(FIX, id, "manifest.json"), "utf8"));

const localFetch = (id: string): typeof fetch => {
  const manifest = loadManifest(id);
  return async (input) => {
    const url =
      typeof input === "string"
        ? input
        : input instanceof URL
          ? input.href
          : input.url;
    const fx = manifest.fixtures.find((f) => f.url === url);
    if (!fx) throw new Error(`unexpected fixture fetch: ${url}`);
    const html = readFileSync(join(FIX, id, fx.file), "utf8");
    return new Response(html, { status: 200, headers: { "content-type": "text/html" } });
  };
};

describe("override coverage", () => {
  it("covers every fixture dir with an override or an honest exemption", () => {
    const missing = fixtureDirs.filter((id) => !(id in OVERRIDES) && !EXEMPT.includes(id));
    expect(missing).toEqual([]);
  });

  it("exempt ids are real sources", () => {
    for (const id of EXEMPT) expect(getSource(id)).toBeDefined();
  });
});

describe("override loop", () => {
  for (const id of fixtureDirs) {
    if (!(id in OVERRIDES)) continue; // exempted — covered by the assertion above
    describe(id, () => {
      const src = getSource(id);
      expect(src).toBeDefined();
      const manifest = loadManifest(id);

      for (const fx of manifest.fixtures) {
        it(`${fx.file} extracts a clean article`, async () => {
          const out = await resolveArticle(src!, fx.url, () => undefined, localFetch(id));
          expect(out.kind).toBe("article");
          if (out.kind !== "article") return;

          const text = out.html.replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();
          expect(text.length).toBeGreaterThanOrEqual(250);

          // the mechanically altered headline proves we extracted this page
          expect(`${out.html}\n${out.title ?? ""}`).toContain(fx.titleMarker);

          // none of the nav-only chrome strings may survive
          for (const marker of fx.navMarkers) {
            expect(out.html).not.toContain(marker);
          }
        });
      }
    });
  }
});
