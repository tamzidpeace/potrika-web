// @vitest-environment jsdom
import { describe, expect, it, beforeEach, afterEach, vi } from "vitest";
import { render, screen, cleanup, fireEvent, act } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StoryRail } from "../src/components/StoryRail";
import { LOGO_IDS } from "../src/lib/logo-manifest";
import type { SnapshotItem, Source } from "../src/lib/types";

const NOW = new Date("2026-11-28T09:00:00Z");
const hoursAgo = (h: number) => new Date(NOW.getTime() - h * 3600_000).toISOString();

const src = (id: string, over: Partial<Source> = {}): Source => ({
  id, name: id, nameBn: id, lang: "bn", region: "bd", kind: "daily", tier: 1,
  website: `https://${id}.example/`, hosts: [id], reader: "full", ...over,
});

const SOURCES: Record<string, Source> = {
  a: src("prothom-alo", { name: "Prothom Alo", nameBn: "প্রথম আলো" }),
  b: src("samakal", { name: "Samakal", nameBn: "সমকাল" }),
};

const ITEMS: SnapshotItem[] = [0, 1].map((k) => ({
  id: `i${k}`,
  src: k === 0 ? "a" : "b",
  title: `শিরোনাম ${k}`,
  link: `https://x.example/${k}`,
  time: hoursAgo(1 + k),
  summary: `সারাংশ ${k}`,
  image: k === 0 ? "https://img.example/1.jpg" : null,
  topic: "national",
  lang: "bn",
  position: 1,
}));

beforeEach(() => {
  localStorage.clear();
  cleanup();
});
afterEach(() => {
  vi.useRealTimers();
  cleanup();
});

describe("StoryRail + StoryOverlay", () => {
  it("renders the rail cards and opens the overlay on click", async () => {
    const user = userEvent.setup();
    render(<StoryRail items={ITEMS} sources={SOURCES} now={NOW} />);
    const cards = document.querySelectorAll(".story");
    expect(cards.length).toBe(2);
    await user.click(cards[0]);
    expect(document.querySelector(".story-view.open")).not.toBeNull();
    expect(screen.getAllByText("শিরোনাম 0").length).toBeGreaterThan(0);
    expect(screen.getByText("প্রথম আলো")).toBeTruthy();
    expect(screen.getByText("পুরো খবর পড়ুন →")).toBeTruthy();
  });

  it("marks earlier segments done and the current one as cur", async () => {
    const user = userEvent.setup();
    render(<StoryRail items={ITEMS} sources={SOURCES} now={NOW} />);
    await user.click(document.querySelectorAll(".story")[1]);
    const segs = [...document.querySelectorAll(".story-bars .seg")];
    expect(segs[0].className).toContain("done");
    expect(segs[1].className).toContain("cur");
  });

  it("a tap on the right half advances, Esc closes", async () => {
    const user = userEvent.setup();
    render(<StoryRail items={ITEMS} sources={SOURCES} now={NOW} />);
    await user.click(document.querySelectorAll(".story")[0]);
    fireEvent.click(document.querySelector(".story-view")!, {
      clientX: 800, clientY: 300,
    });
    expect(screen.getAllByText("শিরোনাম 1").length).toBeGreaterThan(0);
    await user.keyboard("{Escape}");
    expect(document.querySelector(".story-view.open")).toBeNull();
  });

  it("auto-advances after 7 s and stops at the end", async () => {
    vi.useFakeTimers();
    render(<StoryRail items={ITEMS} sources={SOURCES} now={NOW} />);
    fireEvent.click(document.querySelectorAll(".story")[0]);
    expect(screen.getAllByText("শিরোনাম 0").length).toBeGreaterThan(0);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(7000);
    });
    expect(screen.getAllByText("শিরোনাম 1").length).toBeGreaterThan(0);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(7000);
    });
    // last item -> overlay closes
    expect(document.querySelector(".story-view.open")).toBeNull();
  });

  it("does not auto-advance under prefers-reduced-motion", async () => {
    vi.stubGlobal("matchMedia", (q: string) => ({
      matches: q.includes("reduce"),
      addEventListener() {}, removeEventListener() {},
    }));
    vi.useFakeTimers();
    render(<StoryRail items={ITEMS} sources={SOURCES} now={NOW} />);
    fireEvent.click(document.querySelectorAll(".story")[0]);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(7000);
    });
    expect(screen.getAllByText("শিরোনাম 0").length).toBeGreaterThan(0);
    expect(document.querySelector(".story-view.open")).not.toBeNull();
  });

  it("the first card carries the নতুন badge and hint line sits under the rail", () => {
    render(<StoryRail items={ITEMS} sources={SOURCES} now={NOW} />);
    expect(document.querySelector(".story .fresh")).not.toBeNull();
    expect(screen.getByText(/ফুল-স্ক্রিন স্টোরি/)).toBeTruthy();
  });

  it("portals the overlay to document.body — no ancestor can contain position:fixed", async () => {
    // a .rise ancestor keeps a filling transform animation, which per spec makes
    // it the containing block for fixed descendants — the overlay must escape
    // the component tree entirely or inset:0 maps to the section, not viewport
    const user = userEvent.setup();
    render(
      <section className="rise d3" id="lead">
        <StoryRail items={ITEMS} sources={SOURCES} now={NOW} />
      </section>,
    );
    await user.click(document.querySelectorAll(".story")[0]);
    const ov = document.querySelector(".story-view.open")!;
    expect(ov.parentElement).toBe(document.body);
    expect(document.getElementById("lead")!.contains(ov)).toBe(false);
  });

  it("offers prev/next buttons and pause/resume controls the auto-advance", () => {
    vi.useFakeTimers();
    render(<StoryRail items={ITEMS} sources={SOURCES} now={NOW} />);
    fireEvent.click(document.querySelectorAll(".story")[0]);
    // next button advances, prev goes back
    fireEvent.click(screen.getByLabelText("পরের গল্প"));
    expect(screen.getAllByText("শিরোনাম 1").length).toBeGreaterThan(0);
    fireEvent.click(screen.getByLabelText("আগের গল্প"));
    expect(screen.getAllByText("শিরোনাম 0").length).toBeGreaterThan(0);
    // pause halts the 7 s auto-advance
    fireEvent.click(screen.getByLabelText("থামান"));
    act(() => {
      vi.advanceTimersByTime(7000);
    });
    expect(screen.getAllByText("শিরোনাম 0").length).toBeGreaterThan(0);
    // resume restarts it
    fireEvent.click(screen.getByLabelText("চালান"));
    act(() => {
      vi.advanceTimersByTime(7000);
    });
    expect(screen.getAllByText("শিরোনাম 1").length).toBeGreaterThan(0);
    vi.useRealTimers();
  });

  it("prev/next arrows hug the story card inside a shared stage", async () => {
    const user = userEvent.setup();
    render(<StoryRail items={ITEMS} sources={SOURCES} now={NOW} />);
    await user.click(document.querySelectorAll(".story")[0]);
    const stage = document.querySelector(".story-view .story-stage")!;
    expect(stage).toBeTruthy();
    expect(stage.querySelector(".story-card")).toBeTruthy();
    expect(stage.querySelector(".story-arrow.prev")).toBeTruthy();
    expect(stage.querySelector(".story-arrow.next")).toBeTruthy();
  });

  it("rail cards and the overlay head show the real harvested logo", () => {
    if (!LOGO_IDS.includes("prothom-alo")) return; // manifest drift guard
    render(<StoryRail items={ITEMS} sources={SOURCES} now={NOW} />);
    expect(document.querySelector(".story .who .logo-dot.real img")).not.toBeNull();
    fireEvent.click(document.querySelectorAll(".story")[0]);
    expect(document.querySelector(".story-head .logo-dot.real img")).not.toBeNull();
  });

  it("the story body links to the reader", async () => {
    const user = userEvent.setup();
    render(<StoryRail items={ITEMS} sources={SOURCES} now={NOW} />);
    await user.click(document.querySelectorAll(".story")[0]);
    const link = document.querySelector<HTMLAnchorElement>("a.story-body-link");
    expect(link).toBeTruthy();
    expect(link?.getAttribute("href")).toContain("/read?src=prothom-alo");
    expect(screen.getByLabelText("থামান")).toBeTruthy(); // playing by default
  });

  it("renders the ambience backdrop for the current story and neighbour ghosts", async () => {
    const user = userEvent.setup();
    const withImgs = [0, 1, 2].map((k) => ({
      ...ITEMS[k % 2],
      id: `g${k}`,
      image: `https://img.example/g${k}.jpg`,
      time: hoursAgo(1 + k),
    }));
    render(<StoryRail items={withImgs} sources={SOURCES} now={NOW} />);
    const cards = document.querySelectorAll(".story");

    // middle of an image-bearing run: backdrop = current image, ghosts = both neighbours
    await user.click(cards[1]);
    const back = document.querySelector<HTMLImageElement>(".story-backdrop img");
    expect(back?.getAttribute("src")).toBe("https://img.example/g1.jpg");
    expect(
      document.querySelector<HTMLImageElement>(".story-ghost.left img")?.getAttribute("src"),
    ).toBe("https://img.example/g0.jpg");
    expect(
      document.querySelector<HTMLImageElement>(".story-ghost.right img")?.getAttribute("src"),
    ).toBe("https://img.example/g2.jpg");

    // edges: the first card has no left ghost, the last has no right ghost
    await user.keyboard("{ArrowLeft}");
    expect(document.querySelector(".story-ghost.left")).toBeNull();
    expect(document.querySelector(".story-ghost.right")).not.toBeNull();
    await user.keyboard("{ArrowRight}");
    await user.keyboard("{ArrowRight}");
    expect(document.querySelector(".story-ghost.right")).toBeNull();
    expect(document.querySelector(".story-ghost.left")).not.toBeNull();
    await user.keyboard("{Escape}");

    // a story without an image gets no backdrop — the flat dark surface stays
    cleanup();
    render(<StoryRail items={ITEMS} sources={SOURCES} now={NOW} />);
    await user.click(document.querySelectorAll(".story")[1]); // ITEMS[1].image = null
    expect(document.querySelector(".story-backdrop")).toBeNull();
  });
});
