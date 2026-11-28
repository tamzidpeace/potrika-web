"use client";

// Three-state theme switch (U26): light / dark / system as icons, persisted in
// localStorage. Icons are the hand-made set (spec §11: no emoji in the UI).
import { useEffect, useState } from "react";
import { applyTheme, getTheme, type ThemeMode } from "@/lib/theme";
import { UI } from "@/lib/ui-strings";

const sun = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
  </svg>
);
const moon = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
  </svg>
);
const monitor = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="2" y="3" width="20" height="14" rx="2" />
    <path d="M8 21h8M12 17v4" />
  </svg>
);

const MODES: { mode: ThemeMode; title: string; icon: React.ReactNode }[] = [
  { mode: "light", title: UI.bn.themeModeLight, icon: sun },
  { mode: "dark", title: UI.bn.themeModeDark, icon: moon },
  { mode: "system", title: UI.bn.themeModeSystem, icon: monitor },
];

export function ThemeSwitch() {
  const [mode, setMode] = useState<ThemeMode>("system");

  useEffect(() => {
    const stored = getTheme();
    setMode(stored);
    applyTheme(stored);
  }, []);

  const choose = (next: ThemeMode) => {
    setMode(next);
    applyTheme(next);
    localStorage.setItem("potrika-theme", next);
  };

  return (
    <div className="theme-switch" role="group" aria-label={UI.bn.themeGroupLabel}>
      {MODES.map(({ mode: m, title, icon }) => (
        <button
          key={m}
          type="button"
          title={title}
          aria-label={title}
          className={m === mode ? "active" : ""}
          onClick={() => choose(m)}
        >
          {icon}
        </button>
      ))}
    </div>
  );
}
