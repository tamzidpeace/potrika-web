// @vitest-environment jsdom
import { describe, expect, it, beforeEach, vi } from "vitest";
import { render, screen, cleanup, fireEvent } from "@testing-library/react";
import { ManualRefresh } from "../src/components/ManualRefresh";

const FRESH = new Date("2026-11-28T08:00:00Z").toISOString(); // 1h before NOW-ish
const STALE = new Date("2026-11-28T03:00:00Z").toISOString(); // >3h before

beforeEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("ManualRefresh", () => {
  it("refetches the page with cache:reload then reloads", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response("ok"));
    vi.stubGlobal("fetch", fetchMock);
    const reload = vi.fn();
    vi.stubGlobal("location", { ...window.location, reload });
    render(<ManualRefresh generatedAt={FRESH} />);
    fireEvent.click(screen.getByTitle("এখনই সর্বশেষ খবর আনো"));
    await vi.waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.any(String), expect.objectContaining({ cache: "reload" }),
      );
      expect(reload).toHaveBeenCalled();
    });
  });

  it("shows the quiet staleness line when the snapshot is older than 3 h", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-11-28T07:30:00Z")); // STALE is 4.5 h old
    const stale = render(<ManualRefresh generatedAt={STALE} />);
    expect(stale.getByText(/পুরোনো/)).toBeTruthy();
    cleanup();
    vi.setSystemTime(new Date("2026-11-28T08:30:00Z")); // FRESH is 30 min old
    const fresh = render(<ManualRefresh generatedAt={FRESH} />);
    expect(fresh.queryByText(/পুরোনো/)).toBeNull();
  });
});
