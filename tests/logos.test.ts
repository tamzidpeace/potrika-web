// Task 17 — monogram primitives shared by the UI tiles and the logo-pipeline
// fallback: deterministic palette colour dark enough for white letters, and
// the first Bangla letter-cluster of a source name.
import { describe, expect, it } from "vitest";
import { monogramColor, monogramLetter } from "../src/lib/monogram";

const ids = [
  "prothom-alo", "samakal", "daily-star", "bbc-bangla", "kaler-kantho",
  "jugantor", "bdnews24", "dhaka-post", "somoy-tv", "channel-24", "cnn",
  "reuters", "bbc", "al-jazeera", "ittefaq", "bhorer-kagoj", "naya-diganta",
  "manab-kantho", "sangbad", "janakantha", "bangla-tribune", "dinkal",
];

describe("monogramColor", () => {
  it("is deterministic and returns valid 6-digit hex", () => {
    for (const id of ids) {
      expect(monogramColor(id)).toBe(monogramColor(id));
      expect(monogramColor(id)).toMatch(/^#[0-9A-Fa-f]{6}$/);
    }
  });

  it("spreads ids across the 12-colour palette", () => {
    const colours = new Set(ids.map(monogramColor));
    expect(colours.size).toBeGreaterThanOrEqual(6);
    expect(colours.size).toBeLessThanOrEqual(12);
  });

  it("keeps every reachable colour dark enough for white letters", () => {
    const probe = [...ids, "aa", "bb", "cc", "dd", "ee", "ff", "gg", "hh", "zz"];
    for (const hex of new Set(probe.map(monogramColor))) {
      const r = parseInt(hex.slice(1, 3), 16);
      const g = parseInt(hex.slice(3, 5), 16);
      const b = parseInt(hex.slice(5, 7), 16);
      const luminance = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
      expect(luminance).toBeLessThan(0.45);
    }
  });
});

describe("monogramLetter", () => {
  it("takes the first Bangla cluster including its vowel sign or hasant", () => {
    expect(monogramLetter("Prothom Alo", "প্রথম আলো")).toBe("প্");
    expect(monogramLetter("Samakal", "সমকাল")).toBe("স");
    expect(monogramLetter("The Daily Star")).toBe("T");
  });

  it("never returns an empty string", () => {
    expect(monogramLetter("")).toBe("?");
    expect(monogramLetter("   ")).toBe("?");
  });
});
