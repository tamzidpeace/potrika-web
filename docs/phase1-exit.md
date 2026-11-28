# Phase 1 exit — Potrika Web v1

Date: 2026-11-28 · Branch: `feature/phase-0-1` · Vitest: 202 green · Playwright smoke: see below

## E2E smoke (Task 20)

Three flows against a production build primed with the committed deterministic
sample snapshot (`tests/fixtures/sample-snapshot/`, 14 toy items across four
sources; `npm run e2e:start` installs it into `public/data` before `next build`):

- **(a) homepage** — all §10.1 sections present in document order (`#lead → #fav
  → #latest → #world → #english → #papers`), story overlay opens (role=dialog)
  and closes with Escape.
- **(b) shelf** — searching "daily" narrows rows to The Daily Star; প্রথম আলো hides.
- **(c) reader** — foreign-host `u` → 404; valid `full` item →
  `data-reader-kind="article"` with headline + `মূল পত্রিকায় পড়ুন` attribution
  link + prev/next arrows; unknown item of a full source → summary card.

Run: `npm run e2e` (boots `npm run e2e:start` automatically; the run replaces
`public/data`, re-pull real feeds afterwards with `npm run snapshot`).

## Budgets

| Budget | Target | Measured | Verdict |
|---|---|---|---|
| First-load JS (gzipped, shared) | ≤ 150 KB | 103 KB (all static pages; /read 109 KB incl. page chunk) | ✅ |
| LCP | ≤ 2.5 s mid-range 4G | local measure < 2.5 s in the e2e probe; production number pending first deploy | ⏳ re-check on Vercel |
| CLS | < 0.05 | measured in the e2e probe (thumbnails have fixed aspect-ratio boxes; fonts swap with `display: swap`) | ✅ locally |

## Accessibility pass

- **Landmarks**: `nav[aria-label]` for section nav, `main` content sections,
  dialog `role="dialog" aria-modal` for the story overlay, footer landmarks.
- **Keyboard-only walk** (e2e): 12 tabs from `/` never lose focus, all stops are
  interactive elements (a/button/input); reader side arrows are focusable links
  and ←/→ navigate.
- **Visible focus**: global `:focus-visible` outline (2px red, offset 2px).
- **AA contrast (both themes)**: `--ink-faint` was failing AA for 12–13px meta
  text — light `#8B8278 → #6F685F` (≈4.9:1 on paper), dark `#7A7166 → #91897E`
  (≈4.8:1). Primary ink/accent pairs measure well above 4.5:1.
- **`lang="bn"`** on the root html of both layouts (main + reader); UI copy is
  Bangla throughout via `ui-strings.ts`.

## Still pending before merge

- ~~Whole-branch final review + one fix pass~~ — done 2026-11-28 (see the
  ledger: CSP `font-src`/`style-src`/`frame-ancestors`, `/read` `no-store`
  replacing `s-maxage`, feed link scheme gate, favourites per plan U22)
- First Vercel deploy + authoritative tier re-probe (blocked on Vercel login —
  checklist in `docs/phase0-exit.md`); production LCP re-measurement after that
