// @vitest-environment jsdom
import { describe, expect, it, beforeEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { HomepageView } from "../src/components/HomepageView";
import type { Snapshot, SnapshotItem } from "../src/lib/types";

const NOW = new Date("2026-11-28T09:00:00Z");

const mkItem = (id: string, srcId: string, topic: SnapshotItem["topic"], lang: "bn" | "en" = "bn") => ({
  id, src: srcId, title: `খবর ${id}`, link: `https://x/${id}`,
  time: NOW.toISOString(), summary: "সারাংশ", image: null, topic, lang, position: 1,
});

const SNAPSHOT: Snapshot = {
  generatedAt: NOW.toISOString(),
  items: Object.fromEntries(
    [
      mkItem("r1", "prothom-alo", "national"),
      mkItem("r2", "samakal", "economy"),
      mkItem("l1", "prothom-alo", "national"),
      mkItem("l2", "daily-star", "economy", "en"),
      mkItem("l3", "samakal", "sports"),
      mkItem("w1", "bbc-bangla", "world"),
      mkItem("e1", "cnn", "world", "en"),
    ].map((i) => [i.id, i]),
  ),
  rail: ["r1", "r2"],
  latest: ["l1", "l2", "l3"],
  world: ["w1"],
  english: ["e1"],
  favourites: ["r1", "l1"],
  byCategory: { national: ["l1"], economy: ["l2"], sports: ["l3"], world: [], tech: [], general: [] },
  dupes: {},
};

beforeEach(() => {
  localStorage.clear();
  cleanup();
});

describe("HomepageView", () => {
  it("renders the §10.1 sections in order", () => {
    render(<HomepageView snapshot={SNAPSHOT} now={NOW} />);
    const kickers = [...document.querySelectorAll(".kicker")].map(
      (k) => k.childNodes[0]?.textContent,
    );
    expect(kickers).toEqual([
      "আজকের প্রধান খবর",
      "প্রিয় পত্রিকার খবর",
      "সর্বশেষ",
      "বিশ্ব",
      "English",
      "সব পত্রিকা",
    ]);
  });

  it("renders the story rail with the snapshot's rail ids", () => {
    render(<HomepageView snapshot={SNAPSHOT} now={NOW} />);
    const cards = document.querySelectorAll(".story");
    expect(cards.length).toBe(2);
    expect(screen.getAllByText("খবর r1").length).toBeGreaterThan(0);
  });

  it("renders latest, world and english items with thumbnails", () => {
    render(<HomepageView snapshot={SNAPSHOT} now={NOW} />);
    expect(screen.getAllByText("খবর l3").length).toBeGreaterThan(0);
    expect(screen.getAllByText("খবর w1").length).toBeGreaterThan(0);
    expect(screen.getAllByText("খবর e1").length).toBeGreaterThan(0);
    // every item row carries a thumb tile (U20)
    const rows = [...document.querySelectorAll(".item.with-thumb")];
    expect(rows.length).toBeGreaterThan(0);
    for (const row of rows) expect(row.querySelector(".thumb")).not.toBeNull();
  });

  it("shows the dateline, masthead and JSON-LD", () => {    render(<HomepageView snapshot={SNAPSHOT} now={NOW} />);
    expect(document.querySelector(".dateline")).not.toBeNull();
    expect(screen.getAllByText("পত্রিকা").length).toBeGreaterThan(0);
    const ld = document.querySelector('script[type="application/ld+json"]');
    expect(ld?.textContent).toContain("WebSite");
  });

  it("v2: hero lead, flash ticker and section panels", () => {
    render(<HomepageView snapshot={SNAPSHOT} now={NOW} />);
    // hero = the rail's top story; the fixture has no images, so it renders
    // the dark typographic (bare) variant with source/time pills
    const hero = document.querySelector(".hero-card");
    expect(hero).not.toBeNull();
    expect(hero!.className).toContain("bare");
    expect(screen.getAllByText("খবর r1").length).toBeGreaterThan(0);
    expect(document.querySelector(".hero-pills .pill")).not.toBeNull();
    // flash ticker repeats the latest headlines (decorative, aria-hidden)
    expect(document.querySelector(".flash")).not.toBeNull();
    expect(document.querySelector(".flash")!.getAttribute("aria-hidden")).toBe("true");
    expect(document.querySelectorAll(".flash .fh").length).toBeGreaterThan(0);
    // world/english rows sit inside raised panels
    expect(document.querySelectorAll(".panel .item").length).toBeGreaterThan(0);
    // no snapshot -> no hero/ticker either (empty state stays clean)
    cleanup();
    render(<HomepageView snapshot={null} now={NOW} />);
    expect(document.querySelector(".hero-card")).toBeNull();
    expect(document.querySelector(".flash")).toBeNull();
  });

  it("renders an empty state without a snapshot", () => {
    render(<HomepageView snapshot={null} now={NOW} />);
    expect(document.querySelector(".story-rail")).toBeNull();
    expect(screen.getByText(/snapshot/i)).toBeTruthy();
  });
});
