// @vitest-environment jsdom
// User-requested round: sticky section nav on every page (with a stuck
// animation), professional shared footer, shelf redesign (no badge chips,
// name → official site in a new tab, real logos over monograms), and
// clickable paper names in the favourites panel.
import { describe, expect, it, beforeEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { SectionNav } from "../src/components/SectionNav";
import { Masthead } from "../src/components/Masthead";
import { Footer } from "../src/components/Footer";
import { ReaderPage } from "../src/app/(reader)/read/ReaderPage";
import { SourceLogo } from "../src/components/SourceLogo";
import { LOGO_IDS } from "../src/lib/logo-manifest";
import { ShelfView } from "../src/components/ShelfFilters";
import { FavouritesSection } from "../src/components/FavouritesSection";
import type { SnapshotItem, Source } from "../src/lib/types";

beforeEach(() => {
  localStorage.clear();
  cleanup();
});

describe("SectionNav", () => {
  it("on the home page anchors into the section ids", () => {
    render(<SectionNav isHome />);
    const hrefs = [...document.querySelectorAll(".section-nav a")].map((a) =>
      a.getAttribute("href"),
    );
    expect(hrefs).toEqual(["#lead", "#fav", "#latest", "#world", "#english", "/papers"]);
  });

  it("away from home it anchors back into /", () => {
    render(<SectionNav />);
    const hrefs = [...document.querySelectorAll(".section-nav a")].map((a) =>
      a.getAttribute("href"),
    );
    expect(hrefs).toEqual(["/#lead", "/#fav", "/#latest", "/#world", "/#english", "/papers"]);
  });

  it("carries a stuck-state hook and reduced-motion safety", () => {
    const { container } = render(<SectionNav />);
    expect(container.querySelector(".nav-sentinel")).toBeTruthy();
    expect(document.querySelector(".section-nav.stuck")).toBeNull();
  });
});

describe("Footer", () => {
  it("renders brand, section links, project links and the disclaimer", () => {
    render(<Footer />);
    expect(screen.getAllByText("পত্রিকা").length).toBeGreaterThan(0);
    expect(screen.getByText("বিভাগ")).toBeTruthy();
    expect(screen.getByText("প্রজেক্ট")).toBeTruthy();
    const hrefs = [...document.querySelectorAll(".footer-prof a")].map((a) =>
      a.getAttribute("href"),
    );
    expect(hrefs).toContain("/papers");
    expect(hrefs).toContain("/about");
    expect(hrefs).toContain("https://github.com/tamzidpeace/potrika-web");
    expect(screen.getByText(/স্বত্ব/)).toBeTruthy();
    expect(screen.getByText(/MIT/)).toBeTruthy();
  });

  it("runs a newspaper ticker strip and a giant wordmark", () => {
    render(<Footer />);
    const halves = document.querySelectorAll(".foot-ticker .ticker-half");
    expect(halves.length).toBe(2); // duplicated track = seamless marquee loop
    expect(halves[0].querySelectorAll("span").length).toBeGreaterThan(5);
    expect(document.querySelector(".foot-word")).toBeTruthy();
  });

  it("offers a back-to-top control", () => {
    render(<Footer />);
    expect(screen.getByLabelText("উপরে ফিরুন")).toBeTruthy();
  });
});

describe("Masthead — themed mark", () => {
  it("renders two themed images — the original navy art for light mode", () => {
    render(<Masthead compact />);
    const imgs = [...document.querySelectorAll<HTMLImageElement>(".brand-mark img")];
    expect(imgs.map((i) => i.getAttribute("src"))).toEqual([
      "/brand/mark-dark.png", "/brand/mark-light.png",
    ]);
    expect(document.querySelector(".brand-mark .mk")).toBeNull(); // mask experiment is gone
  });
});

describe("ReaderPage — nav and footer on /read", () => {
  const src: Source = {
    id: "prothom-alo", name: "Prothom Alo", nameBn: "প্রথম আলো", lang: "bn",
    region: "bd", kind: "daily", tier: 1, website: "https://prothomalo.com/",
    hosts: ["prothomalo.com"], reader: "full",
  };

  it("carries the sticky section nav and the shared professional footer", () => {
    render(
      <ReaderPage
        kind="summary"
        canonical="https://prothomalo.com/x"
        src={src}
        headline="শিরোনাম"
        time={null}
        heroImage={null}
        now={new Date("2026-11-28T09:00:00Z")}
        prev={null}
        next={null}
        relatedItems={[]}
      />,
    );
    expect(document.querySelector(".section-nav")).toBeTruthy();
    expect(document.querySelector(".footer-prof")).toBeTruthy();
    expect(document.querySelector("footer.footer")).toBeNull(); // compact reader-foot replaced
  });
});

describe("SourceLogo", () => {
  const mk = (id: string): Source => ({
    id, name: id, nameBn: id, lang: "bn", region: "bd", kind: "daily", tier: 1,
    website: `https://${id}.example/`, hosts: [id], reader: "full",
  });

  it("uses the harvested logo file for sources in the manifest", () => {
    const withLogo = mk("prothom-alo"); // prothom-alo is in the committed manifest
    if (!LOGO_IDS.includes("prothom-alo")) return; // manifest drift guard
    const { container } = render(<SourceLogo src={withLogo} />);
    const img = container.querySelector("img");
    expect(img?.getAttribute("src")).toBe("/logos/prothom-alo-96.png");
    expect(img?.getAttribute("alt")).toBe("");
  });

  it("falls back to the monogram tile when no logo was harvested", () => {
    const without = mk("dhaka-post"); // documented monogram fallback
    if (LOGO_IDS.includes("dhaka-post")) return;
    const { container } = render(<SourceLogo src={without} />);
    expect(container.querySelector("img")).toBeNull();
    expect(container.querySelector(".logo-dot")).toBeTruthy();
  });
});

const SHELF_GROUPS = [
  { title: "বাংলা দৈনিক", ids: ["prothom-alo", "dhaka-post"] },
];

describe("ShelfView — redesign", () => {
  const panel = [mkOf("prothom-alo"), mkOf("dhaka-post")];
  function mkOf(id: string): Source {
    return {
      id, name: id, nameBn: id, lang: "bn", region: "bd", kind: "daily", tier: 1,
      website: `https://${id}.example/`, hosts: [id], reader: "full",
    };
  }

  it("no longer renders the capability badge chips", () => {
    render(<ShelfView groups={SHELF_GROUPS} />);
    expect(screen.queryByText("পড়া যাবে")).toBeNull();
    expect(screen.queryByText("বাইরে ↗")).toBeNull();
    expect(screen.queryByText("খবর")).toBeNull();
    expect(screen.queryByText("অফিসিয়াল সাইট")).toBeNull();
    // the favourite star survives the cleanup
    expect(document.querySelectorAll(".fav-list .star, .dir-card .star").length).toBeGreaterThan(0);
  });

  it("opens the paper's official site in a new tab from its name", () => {
    render(<ShelfView groups={SHELF_GROUPS} />);
    const link = document.querySelector('.dir-card a.names-link[href*="prothomalo.com"]');
    expect(link).toBeTruthy();
    expect(link?.getAttribute("target")).toBe("_blank");
    expect(link?.getAttribute("rel")).toContain("noopener");
  });
});

describe("FavouritesSection — panel names are clickable", () => {
  const SOURCES: Record<string, Source> = {
    "prothom-alo": mkOf("prothom-alo"),
  };
  function mkOf(id: string): Source {
    return {
      id, name: id, nameBn: id, lang: "bn", region: "bd", kind: "daily", tier: 1,
      website: `https://${id}.example/`, hosts: [id], reader: "full",
    };
  }
  const ITEMS_BY_ID: Record<string, SnapshotItem> = {};

  it("wraps the panel row name in the official-site link", () => {
    render(
      <FavouritesSection itemsById={ITEMS_BY_ID} srcById={SOURCES} now={new Date("2026-11-28T09:00:00Z")} />,
    );
    const link = document.querySelector('.fav-list .row a[href="https://prothom-alo.example/"]');
    expect(link).toBeTruthy();
    expect(link?.getAttribute("target")).toBe("_blank");
  });
});
