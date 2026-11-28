// @vitest-environment jsdom
import { describe, expect, it, beforeEach } from "vitest";
import { render, screen, cleanup, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ShelfView } from "../src/components/ShelfFilters";
import { outletItems } from "../src/lib/outlet";
import robots from "../src/app/robots";
import sitemap from "../src/app/sitemap";
import { SOURCES, sourceById } from "../src/lib/sources";
import type { SnapshotItem } from "../src/lib/types";

const GROUPS = [
  { title: "বাংলা দৈনিক ও অনলাইন", ids: ["prothom-alo", "samakal"] },
  { title: "ইংরেজি পত্রিকা", ids: ["daily-star"] },
  { title: "টিভি ও নিউজ চ্যানেল", ids: ["somoy-tv"] },
  { title: "আন্তর্জাতিক", ids: ["cnn"] },
];

beforeEach(() => {
  localStorage.clear();
  cleanup();
});

describe("ShelfView", () => {
  it("renders the categorised groups with clickable names (no badge chips)", () => {
    render(<ShelfView groups={GROUPS} />);
    for (const g of GROUPS) {
      expect(screen.getAllByText(g.title).length).toBeGreaterThan(0);
    }
    // the capability chips were removed in the 2026-11-28 redesign
    expect(screen.queryByText("পড়া যাবে")).toBeNull();
    expect(screen.queryByText("বাইরে ↗")).toBeNull();
    // the paper's name is the official-site link, new tab
    const link = document.querySelector<HTMLAnchorElement>(
      '.dir-card a.names-link[href*="prothomalo.com"]',
    );
    expect(link).toBeTruthy();
    expect(link?.getAttribute("target")).toBe("_blank");
  });

  it("searches by Latin and Bangla names", async () => {
    const user = userEvent.setup();
    render(<ShelfView groups={GROUPS} />);
    await user.type(screen.getByPlaceholderText(/পত্রিকার নাম/), "daily");
    expect(screen.getByText("The Daily Star")).toBeTruthy();
    expect(screen.queryByText("প্রথম আলো")).toBeNull();

    cleanup();
    render(<ShelfView groups={GROUPS} />);
    await user.type(screen.getByPlaceholderText(/পত্রিকার নাম/), "প্রথম");
    expect(screen.getByText("প্রথম আলো")).toBeTruthy();
    expect(screen.queryByText("দৈনিক স্টার")).toBeNull();
  });

  it("filters by kind chip", () => {
    render(<ShelfView groups={GROUPS} />);
    fireEvent.click(screen.getByText("টিভি"));
    expect(screen.getByText("সময় টিভি")).toBeTruthy();
    expect(screen.queryByText("প্রথম আলো")).toBeNull();
  });
});

describe("outletItems", () => {
  it("keeps at most 20 items of that source, newest first", () => {
    const items: Record<string, SnapshotItem> = {};
    for (let k = 0; k < 25; k += 1) {
      const id = `p${k}`;
      items[id] = {
        id, src: k < 22 ? "prothom-alo" : "samakal", title: `খবর ${k}`,
        link: `https://x/${k}`, time: new Date(2026, 10, 28, 9, k).toISOString(),
        summary: "", image: null, topic: "national", lang: "bn", position: 1,
      };
    }
    const out = outletItems({ items } as never, "prothom-alo");
    expect(out.length).toBeLessThanOrEqual(20);
    for (const it of out) expect(it.src).toBe("prothom-alo");
    expect(new Date(out[0].time ?? 0).getTime()).toBeGreaterThanOrEqual(
      new Date(out[out.length - 1].time ?? 0).getTime(),
    );
  });
});

describe("seo routes", () => {
  it("robots disallows /read and /api", () => {
    const rules = robots().rules as { disallow: string[] }[];
    const all = rules.flatMap((r) => r.disallow);
    expect(all).toContain("/read");
    expect(all).toContain("/api");
  });

  it("sitemap covers every outlet page", () => {
    const urls = (sitemap() as { url: string }[]).map((e) => e.url);
    expect(urls).toContain("https://potrika-web.vercel.app");
    expect(urls).toContain("https://potrika-web.vercel.app/papers");
    expect(urls).toContain("https://potrika-web.vercel.app/papers/prothom-alo");
    expect(urls).toContain("https://potrika-web.vercel.app/about");
    for (const s of SOURCES) {
      expect(urls).toContain(`https://potrika-web.vercel.app/papers/${s.id}`);
    }
  });

  it("registry backs generateStaticParams", () => {
    expect(sourceById.get("prothom-alo")).toBeDefined();
  });
});
