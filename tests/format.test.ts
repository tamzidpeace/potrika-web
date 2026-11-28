import { describe, expect, it } from "vitest";
import {
  banglaClockTime,
  dhakaDateParts,
  relativeTimeBn,
  toBanglaCalendar,
  toBnDigits,
} from "../src/lib/format";

const NOW = new Date("2026-11-28T09:00:00Z"); // 15:00 Asia/Dhaka

describe("toBnDigits", () => {
  it("converts ASCII digits to Bengali numerals", () => {
    expect(toBnDigits(3)).toBe("৩");
    expect(toBnDigits("26 min")).toBe("২৬ min");
    expect(toBnDigits("৩:০০")).toBe("৩:০০"); // already Bangla
  });
});

describe("relativeTimeBn", () => {
  it("ladder: এইমাত্র / মিনিট / ঘণ্টা / null", () => {
    const at = (m: number) => new Date(NOW.getTime() - m * 60_000).toISOString();
    expect(relativeTimeBn(at(0.2), NOW)).toBe("এইমাত্র");
    expect(relativeTimeBn(at(59), NOW)).toBe("৫৯ মিনিট আগে");
    expect(relativeTimeBn(at(61), NOW)).toBe("১ ঘণ্টা ১ মিনিট আগে");
    expect(relativeTimeBn(at(120), NOW)).toBe("২ ঘণ্টা আগে");
    expect(relativeTimeBn(null, NOW)).toBeNull();
  });

  it("falls back to গতকাল and a bare date beyond a day", () => {
    const yesterday = new Date(NOW.getTime() - 25 * 3600_000).toISOString();
    expect(relativeTimeBn(yesterday, NOW)).toContain("গতকাল");
    const weekAgo = new Date(NOW.getTime() - 7 * 24 * 3600_000).toISOString();
    const rel = relativeTimeBn(weekAgo, NOW);
    expect(rel).not.toContain("গতকাল");
    expect(rel).toMatch(/নভেম্বর/);
  });
});

describe("bangla calendar (traditional Bangladesh reckoning)", () => {
  it("starts Boishakh 1 on 14 April", () => {
    expect(toBanglaCalendar({ y: 2026, m: 3, d: 14 })).toEqual({
      month: "বৈশাখ", day: 1, year: 1433,
    });
  });

  it("matches the approved mockup dateline: 28 Nov 2026 → অগ্রহায়ণ ১৪, ১৪৩৩", () => {
    expect(toBanglaCalendar({ y: 2026, m: 10, d: 28 })).toEqual({
      month: "অগ্রহায়ণ", day: 14, year: 1433,
    });
  });

  it("ends Magh on 12 February, opening Falgun on the 13th (traditional)", () => {
    expect(toBanglaCalendar({ y: 2026, m: 1, d: 12 })).toEqual({
      month: "মাঘ", day: 30, year: 1432,
    });
    expect(toBanglaCalendar({ y: 2026, m: 1, d: 13 })).toEqual({
      month: "ফাল্গুন", day: 1, year: 1432,
    });
    expect(toBanglaCalendar({ y: 2024, m: 1, d: 13 })).toEqual({
      month: "ফাল্গুন", day: 1, year: 1430,
    });
  });
});

describe("dhakaDateParts", () => {
  it("renders the dual-calendar dateline in Asia/Dhaka", () => {
    const parts = dhakaDateParts(new Date("2026-11-28T09:00:00Z"));
    expect(parts.gregorian).toContain("শনিবার");
    expect(parts.gregorian).toContain("২৮ নভেম্বর ২০২৬");
    expect(parts.bangla).toBe("অগ্রহায়ণ ১৪, ১৪৩৩");
  });
});

describe("banglaClockTime", () => {
  it("uses twelve-hour periods (৩:০০ অপরাহ্ন)", () => {
    expect(banglaClockTime(new Date("2026-11-28T09:00:00Z"))).toBe("৩:০০ অপরাহ্ন");
    expect(banglaClockTime(new Date("2026-11-28T05:30:00Z"))).toBe("১১:৩০ সকাল");
  });
});
