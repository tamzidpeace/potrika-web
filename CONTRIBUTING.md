# Contributing to Potrika Web

Thanks for the interest! This is an early beta — the most useful contributions
right now are **bug reports with a URL + screenshot** and **feed corrections**
(dead/outlets that started blocking bots, new outlets worth adding).

## Reporting a bug

Open an issue with:

1. What you did and what you expected
2. What happened (a screenshot helps a lot — this is a visual product)
3. The URL of the page (`/`, `/papers`, `/read?id=…`)

**Dev-server bugs are not prod bugs.** If you can, check the deployed site
first; `next dev` behaves differently (react-refresh needs `'unsafe-eval'`,
which production CSPs rightly block).

## Local setup

```bash
npm ci
npm run snapshot   # fetch live headlines into public/data/ (git-ignored)
npm run dev
```

Verify before you push:

```bash
npm test             # vitest unit + component suites
npm run lint
npm run typecheck
npm run e2e          # playwright smoke; your snapshot is backed up and restored automatically
```

## Ground rules

- **TDD**: write the failing test first, then fix. The suites include drift
  guards (tests that bail out when a logo id disappears) — keep that pattern
  when you extend them.
- A feed that fails **never** fails the build; never add code that lets one
  bad outlet crash the snapshot.
- Don't commit `public/data/` (real snapshot) or the sample fixture should
  only change via `npm run sample-snapshot`.
- Commit messages follow the repo's existing style: `feat:`, `fix:`, `test:`,
  `chore:` prefixes, plain imperative summary.

## Adding an outlet

1. Verify the site is readable server-side and find its feed (or fall back to
   the Bing News RSS `site:` pattern used in `src/lib/sources.ts`).
2. Add the entry to `src/lib/sources.ts` with the right category and tier.
3. `npm run logos:fill` to harvest its logo.
4. `npm run snapshot && npm run dev` — confirm the outlet renders.

Publishers who want their site removed: open an issue or see the opt-out note
on the site's `/about` page.

## License

By contributing you agree that your contributions are licensed under the
[MIT License](LICENSE).
