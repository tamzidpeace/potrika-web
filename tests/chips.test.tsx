// @vitest-environment jsdom
import { describe, expect, it, beforeEach } from "vitest";
import { render, screen, cleanup, fireEvent } from "@testing-library/react";
import { CategoryChips } from "../src/components/CategoryChips";
import type { SnapshotItem, Source } from "../src/lib/types";

const NOW = new Date("2026-11-28T09:00:00Z");

const src = (id: string): Source => ({
  id, name: id, nameBn: id, lang: "bn", region: "bd", kind: "daily", tier: 1,
  website: `https://${id}.example/`, hosts: [id], reader: "full",
});

const mk = (id: string, topic: SnapshotItem["topic"]): SnapshotItem => ({
  id, src: `s-${id}`, title: `খবর ${id}`, link: `https://x/${id}`,
  time: new Date(NOW.getTime() - 60 * 60_000).toISOString(), summary: "",
  image: null, topic, lang: "bn", position: 1,
});

const LATEST = ["n1", "e1", "sp1", "w1", "g1"];
const ITEMS: Record<string, SnapshotItem> = Object.fromEntries(
  [
    mk("n1", "national"), mk("e1", "economy"), mk("sp1", "sports"),
    mk("w1", "world"), mk("g1", "general"),
  ].map((i) => [i.id, i]),
);
const SRCS: Record<string, Source> = Object.fromEntries(
  LATEST.map((id) => [`s-${id}`, src(`s-${id}`)]),
);

beforeEach(() => {
  localStorage.clear();
  cleanup();
});

describe("CategoryChips", () => {
  it("filters the list by chip and shows the count line", () => {
    render(<CategoryChips latestIds={LATEST} itemsById={ITEMS} srcById={SRCS} now={NOW} />);
    expect(screen.getByText("খবর sp1")).toBeTruthy();
    fireEvent.click(screen.getByText("খেলা"));
    expect(screen.getByText("খবর sp1")).toBeTruthy();
    expect(screen.queryByText("খবর n1")).toBeNull();
    expect(screen.getByText(/১টি খবর দেখানো হচ্ছে/)).toBeTruthy();
    fireEvent.click(screen.getByText("সব"));
    expect(screen.getByText("খবর n1")).toBeTruthy();
  });
});
