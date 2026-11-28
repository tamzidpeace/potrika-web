// @vitest-environment jsdom
import { describe, expect, it, beforeEach } from "vitest";
import { render, screen, cleanup, fireEvent } from "@testing-library/react";
import { FavouritesSection } from "../src/components/FavouritesSection";
import type { SnapshotItem, Source } from "../src/lib/types";

const NOW = new Date("2026-11-28T09:00:00Z");
const hoursAgo = (h: number) => new Date(NOW.getTime() - h * 3600_000).toISOString();

const src = (id: string, bn: string): Source => ({
  id, name: id, nameBn: bn, lang: "bn", region: "bd", kind: "daily", tier: 1,
  website: `https://${id}.example/`, hosts: [id], reader: "full",
});

const SOURCES: Record<string, Source> = {
  "prothom-alo": src("prothom-alo", "প্রথম আলো"),
  samakal: src("samakal", "সমকাল"),
  "kaler-kantho": src("kaler-kantho", "কালের কণ্ঠ"),
};

// full snapshot item map (plan U22 signature: `<FavouritesSection itemsById … />`)
const ITEMS_BY_ID: Record<string, SnapshotItem> = Object.fromEntries(
  [0, 1, 2, 3, 4].map((k) => {
    const item: SnapshotItem = {
      id: `i${k}`,
      src: k === 2 ? "kaler-kantho" : k === 3 ? "samakal" : "prothom-alo",
      title: `শিরোনাম ${k}`,
      link: `https://x.example/${k}`,
      time: hoursAgo(1 + k),
      summary: "",
      image: null,
      topic: "national",
      lang: "bn",
      position: 1,
    };
    return [item.id, item];
  }),
);

const shownTitles = () =>
  [...document.querySelectorAll(".col .headline")].map((el) => el.textContent);

beforeEach(() => {
  localStorage.clear();
  cleanup();
});

describe("FavouritesSection", () => {
  it("shows items from the default favourite papers only", () => {
    const panel = [
      ...Object.values(SOURCES),
      src("daily-star", "দৈনিক স্টার"),
      src("bbc-bangla", "বিবিসি বাংলা"),
    ];
    render(
      <FavouritesSection itemsById={ITEMS_BY_ID} srcById={SOURCES} now={NOW} panelSources={panel} />,
    );
    // prothom-alo + samakal items visible, kaler-kantho (non-favourite) not
    expect(screen.getByText("শিরোনাম 0")).toBeTruthy();
    expect(screen.getByText("শিরোনাম 3")).toBeTruthy();
    expect(screen.queryByText("শিরোনাম 2")).toBeNull();
    // panel lists the four defaults
    for (const bn of ["প্রথম আলো", "সমকাল", "দৈনিক স্টার", "বিবিসি বাংলা"]) {
      expect(screen.getAllByText(bn).length).toBeGreaterThan(0);
    }
  });

  it("surfaces a newly starred paper's items from the full item map", () => {
    // a visitor who stars কালের কণ্ঠ (not a build-time default) still gets its
    // items — selection happens client-side over snapshot.items
    localStorage.setItem("potrika-favourites", JSON.stringify(["kaler-kantho"]));
    render(<FavouritesSection itemsById={ITEMS_BY_ID} srcById={SOURCES} now={NOW} />);
    expect(screen.getByText("শিরোনাম 2")).toBeTruthy();
    expect(screen.queryByText("শিরোনাম 0")).toBeNull();
  });

  it("drops a paper's items when it is unstarred in the panel", () => {
    render(<FavouritesSection itemsById={ITEMS_BY_ID} srcById={SOURCES} now={NOW} />);
    const rows = [...document.querySelectorAll(".fav-list .row")];
    const samakalRow = rows.find((r) => r.querySelector(".nm")?.textContent === "সমকাল")!;
    fireEvent.click(samakalRow.querySelector(".star")!);
    expect(screen.queryByText("শিরোনাম 3")).toBeNull();
    expect(JSON.parse(localStorage.getItem("potrika-favourites")!)).not.toContain("samakal");
  });

  it("sorts newest-first with the favourite boost applied, capped at 8", () => {
    render(<FavouritesSection itemsById={ITEMS_BY_ID} srcById={SOURCES} now={NOW} />);
    const titles = shownTitles();
    expect(titles.indexOf("শিরোনাম 0")).toBeLessThan(titles.indexOf("শিরোনাম 3"));
    expect(titles.length).toBeLessThanOrEqual(8);
    expect(titles.length).toBeGreaterThan(0);
  });
});
