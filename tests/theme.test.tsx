// @vitest-environment jsdom
import { describe, expect, it, beforeEach } from "vitest";

// vitest 3's jsdom env exposes window but does not copy localStorage to the
// global scope — mirror it once so components and public/theme.js behave as
// they do in a real browser.
if (typeof localStorage === "undefined") {
  const backing =
    (window as unknown as { localStorage?: Storage }).localStorage ??
    (() => {
      const m = new Map<string, string>();
      return {
        getItem: (k: string) => m.get(k) ?? null,
        setItem: (k: string, v: string) => void m.set(k, v),
        removeItem: (k: string) => void m.delete(k),
        clear: () => m.clear(),
        key: (i: number) => [...m.keys()][i] ?? null,
        get length() {
          return m.size;
        },
      } as Storage;
    })();
  Object.defineProperty(globalThis, "localStorage", {
    value: backing,
    configurable: true,
    writable: true,
  });
}
import { readFileSync } from "node:fs";
import { render, screen, cleanup } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ThemeSwitch } from "../src/components/ThemeSwitch";
import { applyTheme } from "../src/lib/theme";

beforeEach(() => {
  localStorage.clear();
  document.documentElement.removeAttribute("data-theme");
  cleanup();
});

describe("ThemeSwitch", () => {
  it("applies dark mode and persists the choice", async () => {
    const user = userEvent.setup();
    render(<ThemeSwitch />);
    await user.click(screen.getByTitle("ডার্ক মোড"));
    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
    expect(localStorage.getItem("potrika-theme")).toBe("dark");
    expect(screen.getByTitle("ডার্ক মোড").className).toContain("active");
  });

  it("applies light mode", async () => {
    const user = userEvent.setup();
    render(<ThemeSwitch />);
    await user.click(screen.getByTitle("লাইট মোড"));
    expect(document.documentElement.getAttribute("data-theme")).toBe("light");
    expect(localStorage.getItem("potrika-theme")).toBe("light");
  });

  it("system mode removes the attribute so prefers-color-scheme rules run", async () => {
    applyTheme("dark");
    const user = userEvent.setup();
    render(<ThemeSwitch />);
    await user.click(screen.getByTitle("সিস্টেম অনুযায়ী"));
    expect(document.documentElement.getAttribute("data-theme")).toBeNull();
    expect(localStorage.getItem("potrika-theme")).toBe("system");
  });

  it("marks the stored mode active on first render", () => {
    localStorage.setItem("potrika-theme", "dark");
    render(<ThemeSwitch />);
    expect(screen.getByTitle("ডার্ক মোড").className).toContain("active");
    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
  });
});

describe("public/theme.js (pre-paint)", () => {
  it("applies the stored theme before paint, same algorithm as applyTheme", () => {
    const src = readFileSync("public/theme.js", "utf8");
    window.matchMedia = window.matchMedia || (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as unknown as MediaQueryList;
    localStorage.setItem("potrika-theme", "dark");
    (0, eval)(src);
    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");

    localStorage.setItem("potrika-theme", "system");
    document.documentElement.setAttribute("data-theme", "light");
    (0, eval)(src);
    expect(document.documentElement.getAttribute("data-theme")).toBeNull();
  });
});
