# Potrika Web — agent notes

The spec is the source of truth: `docs/superpowers/specs/2026-11-28-potrika-web-design.md`.
The approved UI mockups live in `design/` (reference only — production styles
come from `src/app/globals.css` tokens).

## Commands

- `npm run dev` — dev server
- `npm test` — Vitest (tests live in `tests/`, fixtures in `tests/fixtures/`)
- `npm run lint` / `npm run typecheck`
- `npm run build` — snapshot + static build
- `npm run snapshot` — fetch all feeds → `public/data/` (git-ignored)
- `npm run logos` / `npm run icons` — sharp pipelines (outputs committed)

## Rules

- **Tests are mandatory for any logic change** — a bug fix or feature without a
  failing-test-first cycle does not get committed.
- Conventional Commits (`feat:`, `fix:`, `chore:`, `test:`).
- No database, no analytics, no cookies. The only browser storage is
  `localStorage` keys `potrika-theme` and `potrika-favourites`.
- Never proxy publisher images through Vercel Image Optimization — plain `<img>`.
- `/read` renders third-party HTML: it must keep its strict nonce CSP and the
  sanitiser allow-list exactly as the spec defines it.
- Bangla UI details: no letter-spacing on Bangla, body line-height ≥ 1.7,
  Bengali numerals, `lang="bn"` on Bangla runs.
