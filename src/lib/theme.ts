// Theme choice (spec §16.24): one localStorage key applied as `data-theme`;
// "system" removes the attribute so prefers-color-scheme rules take over.
// public/theme.js duplicates this algorithm pre-paint — keep them in sync
// (a test pins the equivalence).

export const THEME_KEY = "potrika-theme";
export type ThemeMode = "light" | "dark" | "system";

export function getTheme(): ThemeMode {
  const stored = localStorage.getItem(THEME_KEY);
  return stored === "light" || stored === "dark" ? stored : "system";
}

export function applyTheme(mode: ThemeMode): void {
  if (mode === "system") {
    document.documentElement.removeAttribute("data-theme");
  } else {
    document.documentElement.setAttribute("data-theme", mode);
  }
}
