// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Badge, ItemRow, SourceMonogram, Thumb } from "../src/components/ItemRow";
import { PaperStrip } from "../src/components/PaperStrip";
import { FavStar } from "../src/components/FavStar";
import { DEFAULT_FAVOURITE_IDS } from "../src/lib/favourites";
import { monogramColor } from "../src/lib/monogram";
import type { SnapshotItem, Source } from "../src/lib/types";

const NOW = new Date("2026-11-28T09:00:00Z");

const src = (over: Partial<Source>): Source => ({
  id: "prothom-alo",
  name: "Prothom Alo",
  nameBn: "প্রথম আলো",
  lang: "bn",
  region: "bd",
  kind: "daily",
  tier: 1,
  website: "https://www.prothomalo.com/",
  hosts: ["prothomalo.com"],
  reader: "full",
  ...over,
});

const item = (over: Partial<SnapshotItem> = {}): SnapshotItem => ({
  id: "abc123",
  src: "prothom-alo",
  title: "শীতের শুরুতেই রাজধানীর বাতাসে দূষণ চরমে",
  link: "https://www.prothomalo.com/a",
  time: new Date(NOW.getTime() - 60 * 60_000).toISOString(),
  summary: "সারাংশ",
  image: "https://img.example/p.jpg",
  topic: "national",
  lang: "bn",
  position: 1,
  ...over,
});

describe("monogramColor", () => {
  it("is deterministic and within the palette", () => {
    expect(monogramColor("prothom-alo")).toBe(monogramColor("prothom-alo"));
    expect(monogramColor("prothom-alo")).toMatch(/^#[0-9A-F]{6}$/i);
    expect(new Set([monogramColor("a"), monogramColor("b")]).size).toBeGreaterThan(0);
  });
});

describe("SourceMonogram", () => {
  it("renders the Bangla first letters on a coloured tile", () => {
    render(<SourceMonogram src={src({})} />);
    const el = document.querySelector(".logo-dot")!;
    expect(el.textContent).toBeTruthy();
    expect(el.getAttribute("style")).toContain("background");
    cleanup();
  });
});

describe("Thumb", () => {
  it("renders the feed image when present", () => {
    render(<Thumb item={item({})} s={src({})} />);
    const img = document.querySelector(".thumb img")!;
    expect(img.getAttribute("src")).toBe("https://img.example/p.jpg");
    expect(img.getAttribute("loading")).toBe("lazy");
    cleanup();
  });

  it("falls back to the paper tile — never a bare text row (U20)", () => {
    render(<Thumb item={item({ image: null })} s={src({})} />);
    expect(document.querySelector(".thumb.mono")).not.toBeNull();
    expect(document.querySelector(".thumb img")).toBeNull();
    cleanup();
  });
});

describe("Badge", () => {
  it("labels by tier", () => {
    render(<Badge reader="full" />);
    expect(screen.getByText("পড়া যাবে")).toBeTruthy();
    cleanup();
    render(<Badge reader="extract" />);
    expect(screen.getByText("পড়া যাবে")).toBeTruthy();
    cleanup();
    render(<Badge reader="external" />);
    expect(screen.getByText("বাইরে ↗")).toBeTruthy();
    cleanup();
  });
});

describe("ItemRow", () => {
  it("renders eyebrow, relative time, reader link and badge for full sources", () => {
    render(<ItemRow item={item({})} s={src({})} now={NOW} />);
    expect(screen.getByText("প্রথম আলো")).toBeTruthy();
    expect(screen.getByText("১ ঘণ্টা আগে")).toBeTruthy();
    const link = screen.getByText("শীতের শুরুতেই রাজধানীর বাতাসে দূষণ চরমে").closest("a")!;
    expect(link.getAttribute("href")).toBe(
      "/read?src=prothom-alo&u=" + encodeURIComponent("https://www.prothomalo.com/a"),
    );
    expect(screen.getByText("পড়া যাবে")).toBeTruthy();
    cleanup();
  });

  it("links straight out for aggregator items", () => {
    render(
      <ItemRow
        item={item({ src: "kaler-kantho" })}
        s={src({ id: "kaler-kantho", reader: "external", nameBn: "কালের কণ্ঠ" })}
        now={NOW}
      />,
    );
    const link = screen.getByText("শীতের শুরুতেই রাজধানীর বাতাসে দূষণ চরমে").closest("a")!;
    expect(link.getAttribute("href")).toBe("https://www.prothomalo.com/a");
    expect(link.getAttribute("target")).toBe("_blank");
    expect(link.getAttribute("rel")).toContain("noopener");
    expect(screen.getByText("বাইরে ↗")).toBeTruthy();
    cleanup();
  });

  it("shows the merged-stories label when duplicates exist", () => {
    render(
      <ItemRow
        item={item({})}
        s={src({})}
        now={NOW}
        dupPapers={["ইত্তেফাক", "সমকাল"]}
      />,
    );
    expect(screen.getByText(/একই খবর:/)).toBeTruthy();
    expect(screen.getByText(/ইত্তেফাক, সমকাল/)).toBeTruthy();
    cleanup();
  });
});

describe("FavStar", () => {
  it("toggles the favourite in localStorage", async () => {
    const user = userEvent.setup();
    render(<FavStar sourceId="kaler-kantho" />);
    const btn = screen.getByLabelText("প্রিয় করুন")!;
    expect(btn.className).not.toContain("fav");
    await user.click(btn);
    expect(btn.className).toContain("fav");
    expect(JSON.parse(localStorage.getItem("potrika-favourites")!)).toContain("kaler-kantho");
    await user.click(btn);
    expect(btn.className).not.toContain("fav");
    expect(JSON.parse(localStorage.getItem("potrika-favourites")!)).not.toContain("kaler-kantho");
    cleanup();
  });

  it("starts starred for the default favourite papers", () => {
    render(<FavStar sourceId="samakal" />);
    expect(screen.getByLabelText("প্রিয় থেকে বাদ").className).toContain("fav");
    cleanup();
  });

  it("starts favourites with the four default papers", () => {
    expect(DEFAULT_FAVOURITE_IDS).toEqual([
      "prothom-alo", "samakal", "daily-star", "bbc-bangla",
    ]);
  });
});

describe("PaperStrip", () => {
  it("renders pills with counts and the more-link", () => {
    render(
      <PaperStrip
        sources={[src({}), src({ id: "samakal", name: "Samakal", nameBn: "সমকাল" })]}
        counts={{ "prothom-alo": 21, samakal: 16 }}
        moreCount={68}
      />,
    );
    expect(screen.getByText("প্রথম আলো")).toBeTruthy();
    expect(screen.getByText("২১")).toBeTruthy();
    expect(screen.getByText(/আরও/)).toBeTruthy();
    expect(screen.getByText(/৬৮/)).toBeTruthy();
    cleanup();
  });
});
