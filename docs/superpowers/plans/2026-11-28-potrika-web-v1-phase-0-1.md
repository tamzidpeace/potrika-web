# Potrika Web v1 (Phases 0–1) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the free, open-source পত্রিকা web product: an hourly-rebuilt static Next.js site (homepage with story rail, categorised shelf, outlet pages) with a server-side ad-free reader, deployed on Vercel Hobby with no database.

**Architecture:** A snapshot script fetches all feeds before `next build` and writes static JSON (`public/data/`); all pages render from that snapshot and are served from the CDN. The only functions are `/read` (extract or snapshot-served article, strict CSP) and `/api/refresh` + `/api/health`. Vercel Schedules pings `/api/refresh` hourly, which triggers a deploy hook → new build → new deployment.

**Tech Stack:** Next.js 15 (App Router) · React 19 · TypeScript · npm · Vitest + Testing Library · feedsmith, fast-xml-parser, linkedom + @mozilla/readability, sanitize-html, sharp · Playwright smoke · GitHub Actions CI · MIT.

**Spec:** `docs/superpowers/specs/2026-11-28-potrika-web-design.md` (source of truth; probe data beside it). UI reference: `design/` mockups (approved v3) — tokens, spacing and copy come from there. This plan covers **Phases 0 and 1** only; Phase 2 (service worker, search, `/en`, install hints, Lighthouse/Playwright polish beyond the smoke) gets its own plan after Phase 1 ships.

## Global Constraints

- No database. No analytics, no cookies, no trackers. Secrets are only `CRON_SECRET` and the deploy-hook URL (§14).
- Snapshot caps: **≤ 20 items per outlet**; summary **≤ 200 characters**; feed fetch **10 s timeout**, **8 concurrent** (§7.1).
- Extract path: **10 s timeout, ≤ 3 redirects, final host must still be in `hosts`, ≥ 250 characters** required (§10.3).
- `/read` responses: `Cache-Control: public, s-maxage=900, stale-while-revalidate=1800` (decision 7.2 as CDN caching); `noindex`; canonical → original URL.
- Sanitiser allow-list exactly: `p, h2–h4, ul, ol, li, blockquote, a, strong, em, figure, figcaption, img, table, br, hr`; strip `script, style, iframe, object, embed, form, input, button, noscript`, all `on*`/`style` attributes; links `http(s)` only + `rel="nofollow noopener noreferrer"` + new tab; images `loading="lazy" decoding="async" referrerpolicy="no-referrer"` (§10.3).
- CSP per route (§14): static pages allow `script-src 'self' 'unsafe-inline'`, `style-src 'self' 'unsafe-inline'`, `img-src * data: blob:`, `frame-ancestors 'self'`, `object-src 'none'`, `base-uri 'self'`; `/read` is nonce-based (`script-src 'nonce-…' 'strict-dynamic'`, `frame-src 'none'`, `form-action 'none'`). HSTS + `Referrer-Policy` site-wide. Theme pre-paint script is an external file, not inline.
- Theme: one `localStorage` key `potrika-theme` with `light|dark|system`; `system` = attribute removed (§16.24).
- Favourites: `localStorage` only, key `potrika-favourites` (array of source ids); default ids **`prothom-alo`, `samakal`, `the-daily-star`, `bbc-bangla`** (§10.1, U22).
- Score formula constants (§10.1): tierWeight flagship 1.0 / 0.6; freshness 1.0 ≤2 h → 0.35 at 24 h, undated 0.6; position rank 1–3: 1.0, 4–8: 0.85, else 0.7; readerBonus full/extract 1.0, headlines 0.8, external 0.6. favouriteBoost ×1.3 client-side only.
- No paper may take more than 3 of the first 12 slots or 5 slots on the whole page. Dedupe merges near-identical titles **within one language only**.
- Categories (U21) are build-time only: lexicon + feed section metadata; internal keys `national | economy | sports | world | tech | general`; Bangla chips show সব / জাতীয় / অর্থনীতি / খেলা / বিশ্ব / প্রযুক্তি.
- Design tokens (from approved mockups): light paper `#FAF7F2`, ink `#1A1715`, red `#B3261E`; dark paper `#1A1712`, raised `#211D18`, ink `#E9E2D6`, red `#E05A50`. Noto Serif Bengali 700/900 headlines, Noto Sans Bengali UI via `next/font`; Bangla letter-spacing always 0; body line-height ≥ 1.7; nothing Bangla below 14 px.
- **No Vercel Image Optimization for publisher images** — plain `<img>` only. Our own logos/icons use `sharp` at build time.
- Tests are mandatory for all logic (Vitest); Conventional Commits; MIT; README in English with a short Bangla section; `CLAUDE.md`/`AGENTS.md` with commands.
- Node ≥ 20. UI copy lives in one strings module (`src/lib/ui-strings.ts`) so `/en` can be added in Phase 2 without rewrites.

## Review Focus

Failure modes the spec implies but unit tests alone may miss — each is pinned by the named test:

1. **A feed returns garbage, HTML, or a changed shape** → that source is recorded failed in `meta.json` and the build still succeeds. Pinned: Task 7 "one failing feed does not fail the build".
2. **`/read` used as an open proxy** (`u` not http(s), host not in `hosts`, or a redirect escaping `hosts`) → 404 / summary card, **no fetch happens**. Pinned: Task 14 `validateReaderUrl` rejects; Task 15 route test asserts zero outbound fetch on bad `u` and on redirect escape.
3. **Publisher HTML carrying scripts/iframes/`on*`** must never reach a rendered page. Pinned: Task 6 sanitiser tests; re-asserted through the full-source path in Task 14.
4. **Dedupe merging two different stories** (or merging across languages) → false merge loses news. Pinned: Task 5 dedupe tests include a same-title-different-language pair that must stay separate.
5. **An item with no feed image** must still never render as a bare text row — monogram/logo tile fallback (U20). Pinned: Task 10 render test on `Thumb`.

---

### Task 1: Repo foundation and toolchain

**Files:**
- Create: `package.json`, `tsconfig.json`, `next.config.ts`, `vitest.config.ts`, `.gitignore`, `LICENSE`, `README.md`, `CLAUDE.md`, `AGENTS.md`, `.github/workflows/ci.yml`, `.editorconfig`

**Interfaces:**
- Produces: npm scripts used by every later task — `dev`, `build` (`npm run snapshot && next build`), `snapshot` (`node scripts/build-snapshot.mjs`), `logos`, `icons`, `test` (`vitest run`), `lint`, `typecheck` (`tsc --noEmit`), `e2e` (`playwright test`).

- [ ] **Step 1: Scaffold the project** (`npm` init; install deps)

Dependencies: `next@^15`, `react@^19`, `react-dom@^19`; libs `feedsmith`, `fast-xml-parser`, `linkedom`, `@mozilla/readability@^0.6.0`, `sanitize-html`, `sharp`; dev: `typescript`, `vitest`, `jsdom`, `@vitejs/plugin-react`, `@testing-library/react`, `@testing-library/user-event`, `@types/react`, `@types/sanitize-html`, `@types/node`, `eslint`, `eslint-config-next`, `@playwright/test`, `tsx`.

`tsconfig`: strict, `paths: { "@/*": ["./src/*"] }`. `.gitignore`: `node_modules/`, `.next/`, `.vercel/`, `public/data/`, `test-results/`, `playwright-report/`.

- [ ] **Step 2: Write `next.config.ts` security headers + `vitest.config.ts`**

Headers applied to all routes except `/read` (which sets its own): HSTS (`max-age=63072000; includeSubDomains; preload`), `Referrer-Policy: strict-origin-when-cross-origin`, `X-Content-Type-Options: nosniff`, CSP exactly as the Global Constraints static-page line. Vitest: `environmentMatchGlobs` — `**/components/**` → `jsdom`, else `node`; globals off, explicit imports.

- [ ] **Step 3: CI workflow** — `.github/workflows/ci.yml`: on push/PR → `npm ci`, `lint`, `typecheck`, `test`, `build`.

- [ ] **Step 4: Docs + licence** — MIT `LICENSE`; `README.md` (English, one short Bangla section, two-command run: `npm ci && npm run dev`); `CLAUDE.md`/`AGENTS.md` listing the scripts above and the "tests mandatory" rule.

- [ ] **Step 5: Verify and commit**

Run: `npm run lint && npm run typecheck && npm run test` — all green (empty suites allowed). `git init` + first commit `chore: scaffold potrika-web (next 15, react 19, vitest, ci)`.

---

### Task 2: Domain types and `data/sources.ts`

**Files:**
- Create: `src/lib/types.ts`, `data/sources.ts`, `scripts/convert-probe.mjs`
- Modify: move/copy `docs/superpowers/specs/data/2026-11-28-potrika-web-source-probe.json` → `data/2026-11-28-potrika-web-source-probe.json` (commit as-is)
- Test: `tests/types.test.ts`

**Interfaces:**
- Produces (used by everything later):

```ts
type FeedKind = 'rss' | 'atom' | 'sitemap' | 'bing-news' | 'google-news';
type ReaderTier = 'full' | 'extract' | 'external';
type Topic = 'national' | 'economy' | 'sports' | 'world' | 'tech' | 'general';
type Lang = 'bn' | 'en';
interface Source {
  id: string; name: string; nameBn?: string; lang: Lang; region: 'bd' | 'intl';
  kind: 'daily' | 'online' | 'tv' | 'agency' | 'magazine' | 'international';
  tier: 1 | 2; website: string; hosts: string[];
  feed?: { kind: FeedKind; url: string };
  reader: ReaderTier; probeUrl?: string; logo?: string;
}
interface FeedItem { sourceId: string; title: string; link: string; publishedAt: string | null; summary: string; image: string | null; position: number; dated: boolean; }
interface SnapshotItem { id: string; src: string; title: string; link: string; time: string | null; summary: string; image: string | null; topic: Topic; lang: Lang; }
interface Snapshot { generatedAt: string; items: Record<string, SnapshotItem>; rail: string[]; latest: string[]; world: string[]; english: string[]; favourites: string[]; byCategory: Record<Topic, string[]>; dupes: Record<string, string[]>; }
interface Meta { generatedAt: string; feeds: Record<string, { ok: boolean; items: number; ms: number; error?: string }>; }
```

- Also produces `src/lib/sources.ts`: `SOURCES: Source[]`, `sourceById: Map<string, Source>`, `getSource(id): Source | undefined`, `SHELF_GROUPS` (derived: বাংলা দৈনিক ও অনলাইন / ইংরেজি পত্রিকা / টিভি ও নিউজ চ্যানেল / ম্যাগাজিন / আন্তর্জাতিক from `kind + region + lang`, §10.2).

- [ ] **Step 1: Write the failing invariant tests** (`tests/types.test.ts`)

Assert: ~85 sources; ids unique and slug-shaped; the four default-favourite ids exist: `prothom-alo`, `samakal`, `the-daily-star`, `bbc-bangla`; every `reader !== 'external'` source has non-empty `hosts` and a `feed`; `bing-news`/`google-news` feeds ⇒ `reader === 'external'`; every `probeUrl` (when present) is http(s); flagship tier-1 set contains Prothom Alo, Samakal, The Daily Star, BBC Bangla.

- [ ] **Step 2: Run** `npm run test` — fails (`data/sources.ts` missing).

- [ ] **Step 3: Implement `scripts/convert-probe.mjs`** — reads the probe JSON and emits `data/sources.ts` (`export const SOURCES: Source[] = [...]` via a small TS header). Tier mapping from the probe's verified result per §8 tables; keep `probeUrl`; hosts include both site host and feed-link host. Convert once, commit the output (not regenerated in builds).

- [ ] **Step 4: Run** `npm run test` — PASS.

- [ ] **Step 5: Commit** `feat: sources registry converted from probe data (85 outlets, tiers)`.

---

### Task 3: Feed fetching and parsing

**Files:**
- Create: `src/lib/feed.ts`
- Test: `tests/feed.test.ts`, fixtures `tests/fixtures/feeds/*.xml`

**Interfaces:**
- Consumes: `Source` (Task 2).
- Produces: `interface RawFeedEntry { title: string; link: string; publishedAt: string | null; summaryHtml: string; imageCandidates: string[] }` and `fetchFeed(src: Source, opts?: { timeoutMs?: number; fetchImpl?: typeof fetch }): Promise<RawFeedEntry[]>` — throws `FeedError` on non-2xx/timeout/parse failure. Handles `rss`, `atom` (via `feedsmith`), `sitemap` (news sitemap, `fast-xml-parser`), `bing-news` (RSS; publisher URL extracted from the `url=` query parameter of each link), `google-news` (RSS; links kept as-is). Entries stay **raw** — `FeedItem` conversion is Task 4's `normaliseItem`. Timeout via `AbortController`.

- [ ] **Step 1: Write failing tests from fixtures** (short synthetic excerpts, altered titles — never real publisher text)

`tests/fixtures/feeds/`: `rss-minimal.xml` (title+link only), `rss-full.xml` (with `content:encoded` article HTML kept whole in `summaryHtml`, enclosure image in `imageCandidates`, pubDate), `atom-basic.xml`, `news-sitemap.xml`, `bing-news.xml` (link wrapped in `…&url=https%3A%2F%2Fpublisher.example%2Fa&…`, resolved to the publisher URL), `google-news.xml`, `garbage.html`.

Assertions: rss-full yields image candidate + ISO-publishedAt + article HTML in `summaryHtml`; bing resolves `url=` → `https://publisher.example/a`; sitemap yields lastmod as date; google-news entries parse without throwing; garbage throws `FeedError`; 500 response throws `FeedError`; timeout throws `FeedError` (fake timers + aborting `fetchImpl`).

- [ ] **Step 2: Run** `npm run test` — FAIL (module missing).

- [ ] **Step 3: Implement `src/lib/feed.ts`** per the signature; a `fetch` field is injected so tests never hit the network.

- [ ] **Step 4: Run** `npm run test` — PASS.

- [ ] **Step 5: Commit** `feat: feed fetching and parsing (rss/atom/sitemap/bing/google)`.

---

### Task 4: Normalisation

**Files:**
- Create: `src/lib/normalize.ts`
- Test: `tests/normalize.test.ts`

**Interfaces:**
- Consumes: `FeedItem` (Task 3 output).
- Produces:
  - `cleanTitle(title: string, sourceName?: string): string` — strips trailing `" - Paper"`, `" | Paper"`, `" – Paper"` suffixes, collapses whitespace.
  - `toSummary(text: string, max?: number): string` — strips tags/entities, collapses whitespace, hard-cuts at **200** chars on a word boundary (no ellipsis added).
  - `pickImage(item: RawFeedEntry): string | null` — first of: media:content/media:thumbnail, enclosure image, first `<img src>` in content HTML; absolute-ises relative URLs; rejects `data:`/`blob:` (thumbnails must be http(s)).
  - `normaliseItem(src: Source, raw, position: number): FeedItem` — composes the above; `dated:false` for `bing-news`/`google-news` and undated items.

- [ ] **Step 1: Write failing tests** — trailing-suffix variants cleaned; 250-char Bangla text cut to ≤200 with clean word boundary; tag-laden summary → plain text; relative image URL absolute-ised; `data:` image → `null`.

- [ ] **Step 2: Run** — FAIL. **Step 3: Implement.** **Step 4: Run** — PASS.

- [ ] **Step 5: Commit** `feat: feed item normalisation (titles, summaries, images, dates)`.

---

### Task 5: Scoring, categories, dedupe, section selection

**Files:**
- Create: `src/lib/rank.ts`, `src/lib/topics.ts`
- Test: `tests/rank.test.ts`, `tests/topics.test.ts`

**Interfaces:**
- Consumes: `FeedItem`, `Source`.
- Produces:
  - `scoreItem(item: FeedItem, src: Source, now: Date): number` — exactly the §10.1 formula constants.
  - `TOPIC_LEXICON: Record<Exclude<Topic,'world'|'general'>, { bn: string[]; en: string[] }>` (keywords for জাতীয়/অর্থনীতি/খেলা/প্রযুক্তি — curated word lists committed in the file) and `assignTopic(title: string, src: Source): Topic` — lexicon match; `world` for `region:'intl'` sources and BD international-service ids (BBC Bangla, DW Bangla, VOA Bangla); else `general`.
  - `dedupe(items: SnapshotItem[]): { kept: SnapshotItem[]; dupes: Record<string, string[]> }` — near-identical title within one `lang` only (normalise digits/punctuation, similarity ≥ 0.9, Jaccard over 4+ char tokens); best score kept.
  - `selectSections(items: SnapshotItem[], srcById: Map<string, Source>, now: Date): Pick<Snapshot,'rail'|'latest'|'world'|'english'|'favourites'|'byCategory'|'dupes'>` — applies the caps (≤3 of first 12, ≤5 total), aggregator items never in `rail`, `latest` = 18, `rail` ≤ 8, `favourites` = candidate pool for default favourites, `world`/`english` = section pools.

- [ ] **Step 1: Write failing tests** (synthetic items only)

Score: flagship 2 h-old rank-1 full item = 1.0×1.0×1.0×1.0 = **1**; undated headline aggregator = 1.0×0.6×rank×0.6. Freshness interpolation checked at 2 h (1.0), 24 h (0.35). Topics: "ডলারের রেট…" → economy; "টি-টোয়েন্টি…" → sports; BBC Bangla item → world; English headline with `economy` keyword → economy (en lexicon). Dedupe: two same-title bn items merge, best kept, loser in `dupes`; **bn + en same title stay separate**. Caps: a source with 6 top-scored items keeps ≤5 and ≤3 in the first 12. Aggregator item excluded from `rail`.

- [ ] **Step 2: Run** — FAIL. **Step 3: Implement** (similarity helper may live in `rank.ts`). **Step 4: Run** — PASS.

- [ ] **Step 5: Commit** `feat: scoring, topic lexicon, dedupe and section selection`.

---

### Task 6: Sanitiser

**Files:**
- Create: `src/lib/sanitize.ts`
- Test: `tests/sanitize.test.ts`

**Interfaces:**
- Produces: `sanitizeArticleHtml(html: string): string` — implements the Global Constraints sanitiser rules verbatim (tag allow-list, removal list, attribute policy, link/image policies).

- [ ] **Step 1: Write failing tests** — input with `<script>`, `<iframe>`, `onclick`, `style=` attribute, `<form>`, `javascript:` href, `<table>` kept, relative link; assert: all removed/stripped; kept `a` has `rel="nofollow noopener noreferrer"` + `target="_blank"` + http(s)-only (non-http `a` unwrapped to text); kept `img` carries `loading/decoding/referrerpolicy` exactly; allow-listed tags survive; `figure/figcaption/blockquote` survive.

- [ ] **Step 2: Run** — FAIL. **Step 3: Implement** with `sanitize-html` (transform hooks add the link/image attributes). **Step 4: Run** — PASS.

- [ ] **Step 5: Commit** `feat: article sanitiser with strict allow-list`.

---

### Task 7: Snapshot builder

**Files:**
- Create: `src/lib/snapshot.ts`, `scripts/build-snapshot.mjs`
- Test: `tests/snapshot.test.ts`

**Interfaces:**
- Consumes: Tasks 2–6.
- Produces:
  - `buildSnapshot(sources: Source[], opts?: { fetchImpl?: typeof fetch; now?: Date; concurrency?: number }): Promise<{ snapshot: Snapshot; meta: Meta; full: Record<string, Record<string, string>> }>` — fetches with **8 concurrent, 10 s**; runs Task 4 normalisation → Task 5 ranking; for `reader:'full'` sources sanitises each item's article HTML (Task 6) into `full[sourceId][itemId]`; **any feed failure is caught, recorded in `meta.feeds[id].error`, and never rejects**.
  - `writeSnapshot(dir, artifacts)` — writes `snapshot.json`, `meta.json`, `full/<id>.json`, `search-index.json` (`[{ t, s, u }]`). Script `build-snapshot.mjs` calls both with `public/data` (git-ignored) and `process.exitCode = 0` even with failed feeds.
  - Item id: `sha1(sourceId + '|' + link)` first 12 hex chars.

- [ ] **Step 1: Write failing tests** — inject a `fetchImpl` serving saved XML fixtures per source id; one source returns `garbage.html`: assert `meta.feeds[bad].ok === false`, snapshot still contains the good sources, `rail`/`latest` ids all resolve in `items`, `full` HTML has no `<script` and no `on*`, every item has `summary.length <= 200`, per-source item count ≤ 20, `search-index.json` entries shape `{t,s,u}`.

- [ ] **Step 2: Run** — FAIL. **Step 3: Implement.** **Step 4: Run** — PASS. **Step 5:** Run `npm run snapshot` once locally (writes `public/data/`) and eyeball `meta.json` — expected: most BD feeds ok from this network; do **not** commit `public/data`.

- [ ] **Step 6: Commit** `feat: hourly snapshot builder (static JSON, per-source failure isolation)`.

---

### Task 8: App skeleton — fonts, tokens, theme, masthead, icons

**Files:**
- Create: `src/app/layout.tsx`, `src/app/globals.css`, `src/app/page.tsx` (placeholder), `src/components/ThemeSwitch.tsx`, `src/components/Masthead.tsx`, `src/lib/theme.ts`, `src/lib/ui-strings.ts`, `public/theme.js`, `scripts/build-icons.mjs`
- Copy: `design/assets/potrika-mark.png` → `public/brand/mark-dark.png`; `design/assets/potrika-mark-light.png` → `public/brand/mark-light.png`
- Test: `tests/theme.test.tsx`, `tests/ui-strings.test.ts`

**Interfaces:**
- Produces:
  - `src/lib/ui-strings.ts`: `type Lang = 'bn' | 'en'`; `const UI: Record<Lang, Record<StringKey, string>>` (**bn filled now, en left as Phase 2**), keys for every visible string (nav labels, section titles, badges `read/headline/external`, dateline labels, refresh, staleness, reader labels incl. `prevLabel:'আগের খবর'`, `nextLabel:'পরের খবর'`, `related:'এই খবরের সাথে সম্পর্কিত'`, `readFull:'পুরো খবর পড়ুন'`, `original:'মূল পত্রিকায় পড়ুন'`, footer, about).
  - `src/lib/theme.ts`: `applyTheme(mode)`, `getTheme(): 'light'|'dark'|'system'`, `THEME_KEY = 'potrika-theme'`.
  - `public/theme.js` — pre-paint, dependency-free: reads the key, sets/removes `data-theme` (same algorithm, duplicated deliberately so it works before hydration).
  - `layout.tsx`: `lang="bn"`, `next/font/google` — `Noto_Serif_Bengali` (700, 900), `Noto_Sans_Bengali` (400, 500, 600, 700), `display:'swap'`; CSS vars `--font-serif/--font-sans`; `<script src="/theme.js">` external; theme-color metas.
  - `globals.css` — tokens and base rules ported from `design/styles.css` (both dark blocks, noise overlay, focus styles).
  - `Masthead.tsx` (server) — brand mark pair + wordmark + tagline; `ThemeSwitch.tsx` (client) — three icon buttons wired to `applyTheme` + `localStorage`.
  - `scripts/build-icons.mjs` (sharp) — generates `public/icons/icon-192.png`, `icon-512.png`, `apple-touch-icon.png`, `favicon.ico`, and a static `public/og.png` from the brand mark + paper background.

- [ ] **Step 1: Write failing tests** — `theme.test.tsx`: clicking each switch button sets/removes `data-theme` on `<html>` and persists `localStorage['potrika-theme']`; initial active button comes from storage. `ui-strings.test.ts`: every key in `bn` exists (assert a fixed key list incl. `readFull`, `nextLabel`); no value contains "TODO".

- [ ] **Step 2: Run** — FAIL. **Step 3: Implement** per signatures; keep the pre-paint script's algorithm byte-equivalent to `applyTheme`'s (test both against the same 3 cases in `tests/theme.test.tsx` by evaluating the file's contents).

- [ ] **Step 4: Run** — PASS. Then `npm run icons` and commit generated icons.

- [ ] **Step 5: Commit** `feat: app shell — bangla fonts, broadsheet tokens, three-state theme, brand masthead`.

---

### Task 9: Bangla formatting utilities

**Files:**
- Create: `src/lib/format.ts`
- Test: `tests/format.test.ts`

**Interfaces:**
- Produces:
  - `toBnDigits(input: string | number): string` — ASCII digits → ০-৯.
  - `relativeTimeBn(iso: string | null, now: Date): string | null` — "২৬ মিনিট আগে", "১ ঘণ্টা ৫ মিনিট আগে", "৩ ঘণ্টা আগে", then "আজ ১৪:২০", "গতকাল…", else `d MMM` Bangla; `null` for undated.
  - `dhakaDateParts(d: Date): { gregorian: string; bangla: string }` — masthead line "শনিবার, ২৮ নভেম্বর ২০২৬ · অগ্রহায়ণ ১৪, ১৪৩৩"; Bangla calendar per the **revised (2019) Bangladesh calendar** (Boishakh–Kartik 31 days, the rest 30, 1 Boishakh = 14 April), era offset 593/594 across mid-April.
  - `banglaClockTime(d: Date): string` — "৩:০০ অপরাহ্ন" style.

- [ ] **Step 1: Write failing tests** with fixed `now` — `toBnDigits(3.5)` etc.; relative ladder boundaries (59 min, 61 min, 2 h, 25 h); **calendar anchor dates**: 2026-04-14 → `boishakh 1, 1433`, 2026-11-28 → `অগ্রহায়ণ ১৪, ১৪৩৩`, 2026-02-13 → `মাঘ ৩০, ১৪৩২` (last day of Magh in the revised calendar), 2024-02-13 (leap-year Februard) → `মাঘ ৩০, ১৪৩০`; Dhaka tz: a UTC instant 2026-11-28T09:00Z → Saturday 28 November in Dhaka (15:00).

- [ ] **Step 2: Run** — FAIL. **Step 3: Implement** (pure functions; calendar via fixed month-length table, no external date lib). **Step 4: Run** — PASS.

- [ ] **Step 5: Commit** `feat: bangla numerals, relative time, dual-calendar dateline`.

---

### Task 10: Shared UI components (server)

**Files:**
- Create: `src/components/Thumb.tsx`, `src/components/ItemRow.tsx`, `src/components/Badge.tsx`, `src/components/Kicker.tsx`, `src/components/SourceMonogram.tsx`, `src/components/PaperStrip.tsx`, `src/components/FavStar.tsx` (client)
- Test: `tests/components.test.tsx`

**Interfaces:**
- Consumes: `SnapshotItem`, `Source`, UI strings.
- Produces:
  - `<SourceMonogram src={Source} size={28} />` — colour derived from `id` (deterministic hash → fixed palette of 12 backgrounds), white serif letter = first grapheme of `nameBn ?? name`.
  - `<Thumb item={SnapshotItem} src={Source} />` — 4:3 `<img>` (plain `<img>`, `loading="lazy"`, fixed aspect to keep CLS < 0.05) or monogram tile when `image` is null (**U20: never a bare row**).
  - `<Badge reader={ReaderTier} />` — পড়া যাবে / শুধু শিরোনাম / বাইরে ↗ (strings module).
  - `<ItemRow item src now />` — eyebrow (paper name, red) + relative time + headline link + badge + `<Thumb>`; external-link mark for `external` items (`rel="noopener noreferrer" target="_blank"`).
  - `<FavStar sourceId />` (client) — toggles id in `potrika-favourites` (Task 8 strings; `localStorage` lib `src/lib/favourites.ts`: `getFavourites()`, `setFavourites()`, `DEFAULT_FAVOURITES = ['prothom-alo','samakal','the-daily-star','bbc-bangla']`).
  - `<PaperStrip sources />` — pills with logo-dot, name, count, `<FavStar>`.

- [ ] **Step 1: Write failing render tests** — item with `image:null` renders monogram tile (and never an `<img>`); external item's anchor carries `target/rel`; Badge labels per tier from strings; `FavStar` click flips `fav` class and storage entry; monogram colour stable for same id (two renders, same class/background).

- [ ] **Step 2: Run** — FAIL. **Step 3: Implement.** **Step 4: Run** — PASS.

- [ ] **Step 5: Commit** `feat: shared item components with thumbnail-monogram fallback and favourite star`.

---

### Task 11: Interactive homepage clients

**Files:**
- Create: `src/components/StoryRail.tsx`, `src/components/StoryOverlay.tsx`, `src/components/FavouritesSection.tsx`, `src/components/CategoryChips.tsx`, `src/components/ManualRefresh.tsx`
- Test: `tests/story-overlay.test.tsx`, `tests/favourites.test.tsx`, `tests/chips.test.tsx`, `tests/refresh.test.tsx`

**Interfaces:**
- Consumes: Task 10 components, `Snapshot` sections, favourites lib, strings.
- Produces:
  - `<StoryRail items sources />` (client) — horizontal 9:15 cards; click → `<StoryOverlay items startAt onClose />` (client): segmented progress bars (7 s per segment, CSS animation restart per segment), paper + time + image + headline + summary + `readFull` button, right-half tap/`ArrowRight` = next, left-third tap/`ArrowLeft` = prev, Esc/✕/backdrop = close, `setTimeout` auto-advance **disabled when `matchMedia('(prefers-reduced-motion: reduce)')` matches**, body scroll locked while open, focus moves into dialog.
  - `<FavouritesSection itemsById srcById />` (client) — items whose `src ∈ getFavourites()`; sorts with favouriteBoost **×1.3 applied here only**; renders the favourites panel (default list rows + star toggles + link to `/papers`) and an empty-state when a favourited paper has no items.
  - `<CategoryChips byCategory latestIds />` (client) — chips সব/জাতীয়/অর্থনীতি/খেলা/বিশ্ব/প্রযুক্তি filter the rendered list; shows "Nটি খবর" count line when filtered (Bangla numerals).
  - `<ManualRefresh generatedAt />` (client) — refresh button: `fetch(location.href, { cache: 'reload' })` then `location.reload()`; also renders the quiet staleness line when `generatedAt` is > 3 h old ("স্ন্যাপশট পুরোনো…").

- [ ] **Step 1: Write failing tests** — Overlay: opens at `startAt`, `cur` segment advances with fake timers, right tap → next + previous segments `done`, Esc closes and restores `body.style.overflow`; with reduced-motion stubbed true, no timer runs and the current segment shows full. Favourites: default 4 ids picked from `itemsById` without storage; unstar a paper → its items vanish; boost order: equal scores, favourited item ranks above non-favourited. Chips: clicking খেলা shows only sports ids and the count line; সব resets. Refresh: button fetches current href with `cache:'reload'` (mock) — staleness line appears when `generatedAt` is 4 h old, absent when fresh.

- [ ] **Step 2: Run** — FAIL. **Step 3: Implement.** **Step 4: Run** — PASS.

- [ ] **Step 5: Commit** `feat: story rail + overlay, favourites section, category chips, manual refresh`.

---

### Task 12: Homepage assembly (`/`)

**Files:**
- Modify: `src/app/page.tsx`, `src/app/layout.tsx` (metadata)
- Create: `src/lib/page-data.ts`, `src/components/Footer.tsx`
- Test: `tests/homepage.test.tsx`

**Interfaces:**
- Consumes: Tasks 7–11.
- Produces: `src/lib/page-data.ts`: `loadSnapshot(): Promise<Snapshot | null>` — reads `public/data/snapshot.json` at build time (fs), `null` when absent so dev works before the first snapshot run. Homepage (server component) renders §10.1 order exactly: Masthead+topline (theme switch, language link placeholder → `/en` hidden until Phase 2) → dateline (`dhakaDateParts` + `banglaClockTime` + ManualRefresh) → StoryRail → FavouritesSection → সর্বশেষ + CategoryChips → বিশ্ব → English → PaperStrip → Footer. Every list item = `<ItemRow>`; items present in `dupes` show the "একই খবর: X, Y" label from their `dupes` entry. JSON-LD `WebSite` + `ItemList` of outlets; `<title>`/description from strings.

- [ ] **Step 1: Write failing test** — render `/` with a small in-memory `Snapshot` fixture: sections appear in order (assert heading texts from strings in DOM order); every rendered item id exists in the fixture; rail has ≤ 8 cards; homepage with `loadSnapshot() === null` renders the empty state without throwing; page contains JSON-LD `WebSite`.

- [ ] **Step 2: Run** — FAIL. **Step 3: Implement.** **Step 4: Run** — PASS; then `npm run dev` and eyeball against `design/home.html` (story rail, favourites, chips working).

- [ ] **Step 5: Commit** `feat: homepage — story rail, favourites, latest with chips, world, english, paper strip`.

---

### Task 13: Shelf, outlet page, about, sitemap

**Files:**
- Create: `src/app/papers/page.tsx`, `src/app/papers/[id]/page.tsx`, `src/app/about/page.tsx`, `src/components/ShelfFilters.tsx`, `src/app/robots.ts`, `src/app/sitemap.ts`
- Test: `tests/shelf.test.tsx`, `tests/outlet.test.tsx`

**Interfaces:**
- Consumes: `SHELF_GROUPS`, `ItemRow`, snapshot data.
- Produces:
  - `/papers` — groups in §10.2 order (বাংলা দৈনিক ও অনলাইন · ইংরেজি পত্রিকা · টিভি ও নিউজ চ্যানেল · ম্যাগাজিন · আন্তর্জাতিক), each row: monogram/logo, Bangla+Latin name, kind, `<Badge>`; actions "খবর" (outlet page) + official site (new tab); `<ShelfFilters>` (client): text search over both names + kind/language chips, mobile = scrollable chips.
  - `/papers/[id]` — outlet head (logo/monogram, names, capability line, official-site button, FavStar) + that outlet's newest ≤ 20 `<ItemRow>`s; `generateStaticParams` from `SOURCES`; `notFound()` for unknown ids.
  - `/about` — how it works, data sources, trademark disclaimer, publisher opt-out link (mailto), repo link (strings).
  - `sitemap.ts` — `/`, `/papers`, every `/papers/[id]`, `/about`; `robots.ts` — allow all, **disallow `/read` and `/api`**.

- [ ] **Step 1: Write failing tests** — shelf: groups derived from fixture sources correctly (a tv source lands in টিভি…); ShelfFilters query "দৈনিক স্টার" and "daily" both match The Daily Star row; unknown outlet id → not-found. Outlet page: renders ≤ 20 rows and the official link. robots disallows `/read`.

- [ ] **Step 2: Run** — FAIL. **Step 3: Implement.** **Step 4: Run** — PASS.

- [ ] **Step 5: Commit** `feat: categorised shelf, outlet pages, about, seo routes`.

---

### Task 14: Reader library

**Files:**
- Create: `src/lib/reader.ts`, `data/extract-overrides.ts`
- Modify: `data/sources.ts` (only if conversion missed it — do not change tiers here)
- Test: `tests/reader.test.ts`, fixtures `tests/fixtures/articles/*.html` (short synthetic article pages, altered text)

**Interfaces:**
- Consumes: `Source`, snapshot files, `sanitizeArticleHtml`.
- Produces:
  - `interface Override { content?: string; remove?: string[] }`; `data/extract-overrides.ts`: `export const OVERRIDES: Record<string, Override> = {}` (filled per-site in Task 19).
  - `validateReaderUrl(src: Source, u: string): URL | null` — http(s) + hostname ∈ `src.hosts` (exact host or subdomain of an allowlisted host), else `null`.
  - `resolveArticle(src, u, loadFull: (itemId) => string | undefined, fetchImpl): Promise<{ kind: 'article'; html: string; title?: string } | { kind: 'summary' }>` — `full`: `u` must match a snapshot item of that source (else summary); `extract`: fetch (10 s, ≤ 3 redirects, **final response URL host re-checked against `hosts`**), DOM via `linkedom`, apply `OVERRIDES[src.id]` (content selector / remove-list) + generic ad/share/nav class-pattern removal, `@mozilla/readability`, sanitise, require ≥ 250 chars.
  - `sectionOrderFor(itemId: string, snapshot: Snapshot): string[]` — returns the section array (`rail`/`latest`/`world`/`english`/`byCategory[t]`) that contains the item, else `latest` (§16.26 "the section the article came from").
  - `neighbours(itemId: string, orderedIds: string[]): { prev: string | null; next: string | null }` — snapshot-order walk.
  - `related(item: SnapshotItem, all: SnapshotItem[]): SnapshotItem[]` — same `topic` first, then same `src`, exclude self, ≤ 4.

- [ ] **Step 1: Write failing tests** — validation: `javascript:` → null; host not in list → null; subdomain of allowlisted host → allowed. Full path: matching item → sanitised html returned; unknown `u` → summary. Extract: fixture page → ≥250 chars, no nav/ad remnants, override `content` selector honoured; final-URL-on-different-host (mocked redirect) → summary, fetch counted (no second fetch beyond the redirect chain); page < 250 chars → summary. `neighbours` at both ends → nulls. `sectionOrderFor`: item only in `world` → returns `world`; item in no section → `latest`. `related`: topic-matched before same-source, no self, ≤4.

- [ ] **Step 2: Run** — FAIL. **Step 3: Implement.** **Step 4: Run** — PASS.

- [ ] **Step 5: Commit** `feat: reader library — allowlist validation, extraction, neighbours, related`.

---

### Task 15: `/read` route

**Files:**
- Create: `src/app/read/route.ts`, `src/app/read/ReaderPage.tsx` (component rendering both kinds), `src/components/ReaderNav.tsx` (client: side arrows + ←/→ + bottom prev/next cards)
- Test: `tests/read-route.test.ts`

**Interfaces:**
- Consumes: Task 14, snapshot loader (fs read of `public/data/` — decided [B]: the function reads the bundled files from disk, not over HTTP).
- Produces: `GET /read?src=<id>&u=<url>` — 404 when `src` unknown or `validateReaderUrl` fails; renders the article page (reader-bar with outlet logo + name + `original` link, headline, byline when the feed/extraction provides one, hero image, sanitised body, copyright note, prev/next arrows/cards from `sectionOrderFor`+`neighbours`, related list) or the summary card (title/outlet/time/summary/image + prominent original link); response headers: strict nonce CSP (`script-src 'nonce-…' 'strict-dynamic'`, `frame-src 'none'`, `form-action 'none'`, no `unsafe-inline`), `X-Robots-Tag: noindex`, `Cache-Control: public, s-maxage=900, stale-while-revalidate=1800`, `<link rel="canonical" href=original>`; root element carries `data-reader-kind="article" | "summary"` (used by the re-probe script).

- [ ] **Step 1: Write failing route tests** (jsdom-free, call the handler) — bad `u` → 404 **and** injected `fetchImpl` never called; valid `full` item → 200, body contains `data-reader-kind="article"`, CSP header has a fresh nonce and no `unsafe-inline`, `X-Robots-Tag: noindex`, canonical present, prev/next ids rendered; extract-missing → `data-reader-kind="summary"`.

- [ ] **Step 2: Run** — FAIL. **Step 3: Implement.** **Step 4: Run** — PASS. Manual: `npm run dev` → open a real `full` item's `/read` URL and compare against `design/read.html`.

- [ ] **Step 5: Commit** `feat: /read route — strict nonce csp, noindex, prev-next, related, summary fallback`.

---

### Task 16: `/api/refresh`, `/api/health`, schedule wiring

**Files:**
- Create: `src/app/api/refresh/route.ts`, `src/app/api/health/route.ts`, `vercel.json`
- Test: `tests/api.test.ts`

**Interfaces:**
- Produces:
  - `GET /api/refresh` — requires header `x-cron-secret` === `process.env.CRON_SECRET` (401 otherwise); POSTs `process.env.VERCEL_DEPLOY_HOOK_URL`; returns `{ triggered: true }`; never includes secrets in the response. Timeout 10 s; hook failure → 502 with no secret leakage.
  - `GET /api/health` — `{ generatedAt, failed: [{ id, error }], ok: generatedAt within 3 h }` read from `public/data/meta.json`; 200 always.
  - `vercel.json` — `{"ignoredBuildStep": null}` documented in README; schedule created in the dashboard (README section: Schedules → hourly → `GET /api/refresh` + `x-cron-secret` header) **plus** the documented GitHub Actions hourly ping fallback (workflow file `.github/workflows/refresh.yml`, `workflow_dispatch` + `schedule`, calls the production URL with the secret from a repo secret).

- [ ] **Step 1: Write failing tests** — wrong/missing secret → 401 and hook never fetched; correct secret → hook fetched once, 200 body has no env values; health with fixture meta → shape + `ok:false` when generatedAt is 4 h old.

- [ ] **Step 2: Run** — FAIL. **Step 3: Implement.** **Step 4: Run** — PASS.

- [ ] **Step 5: Commit** `feat: hourly refresh endpoint, health summary, ci ping fallback`.

---

### Task 17: Logo and share-image pipeline

**Files:**
- Create: `scripts/build-logos.mjs`, `public/logos/` (committed output)
- Test: `tests/logos.test.ts`

**Interfaces:**
- Produces: `public/logos/<id>.png` at 96/192/512 px (square, padded) harvested from favicon / apple-touch-icon / og:image per source; failures → generated monogram tile (`sharp` renders `SourceMonogram`'s colour + first Bangla grapheme). Results are **committed**; builds never fetch logos. Also regenerates `public/og.png` if missing. `monogramColor(id): string` exported from `src/lib/monogram.ts` (shared with the component) and unit-tested (deterministic, 12-colour palette, white-letter contrast).

- [ ] **Step 1: Write the failing test** for `monogramColor` (stable output, valid hex, different ids spread over the palette).

- [ ] **Step 2: Run** — FAIL. **Step 3: Implement `src/lib/monogram.ts`.** **Step 4: Run** — PASS.

- [ ] **Step 5: Run** `npm run logos` (network needed) — expect most of the ~85 sources to produce files; list failures in `docs/logo-harvest-2026-11-28.md`; commit `public/logos/` + report. Commit: `feat: build-time logo harvest with monogram fallback`.

---

### Task 18: First deploy and tier re-probe from Vercel

**Files:**
- Create: `scripts/reprobe.mjs`, `docs/vercel-reprobe-2026-12-XX.json` (output), `docs/phase0-exit.md`
- Modify: `data/sources.ts` (tier corrections only)

**Interfaces:**
- Consumes: deployed site, `Source.probeUrl`.
- Produces: `scripts/reprobe.mjs` — for every source with `reader !== 'external'` and a `probeUrl`, requests `BASE_URL/read?src=<id>&u=<probeUrl>` and inspects `data-reader-kind` + presence of article text; writes a JSON report `{ id, before, after }` and prints suggested `sources.ts` tier changes. **Per U15: tiers are corrected to what Vercel actually gets** (e.g. an `extract` that fails from Vercel becomes `external` with its feed retained as headlines if the feed still parses).

- [ ] **Step 1: Implement `scripts/reprobe.mjs`** (plain Node; no test — verified by running).

- [ ] **Step 2: Deploy** — create the Vercel project (`potrika-web`, per §16.14 the URL is `potrika-web.vercel.app`), set env (`CRON_SECRET`, `VERCEL_DEPLOY_HOOK_URL`), deploy `main`. Wire the deploy hook + schedule per Task 16's README section.

- [ ] **Step 3: Run the re-probe** — `BASE_URL=https://potrika-web.vercel.app node scripts/reprobe.mjs`; apply tier corrections to `data/sources.ts`; run `npm run test` (invariants still pass); commit `fix: tiers re-verified from vercel deployment`.

- [ ] **Step 4: Measure** — record build time + function usage in `docs/phase0-exit.md`; start the 2-day unattended hourly rebuild (Phase 0 exit criterion: rebuilds every hour for two days; a failed feed never breaks a build — verify via `/api/health` and deployment history).

---

### Task 19: Fixtures and per-site extraction overrides

**Files:**
- Create: `scripts/fetch-fixtures.mjs`, `tests/fixtures/articles/<id>/a.html` + `b.html` (per reader-tier outlet), `data/extract-overrides.ts` (filled), `tests/overrides.test.ts`

**Interfaces:**
- Consumes: `OVERRIDES` shape from Task 14; `probeUrl` per source.
- Produces: for each `extract` source, two saved article pages (short excerpts, **titles altered**, ads intact on purpose) + a passing override (or a deliberate empty override when the generic extractor suffices). `tests/overrides.test.ts` loops `OVERRIDES`: every entry's fixture extracts ≥ 250 chars, contains the altered title sentence, and contains none of the page's nav-marker strings recorded beside the fixture.

- [ ] **Step 1: Implement `scripts/fetch-fixtures.mjs`** — downloads both fixture pages per source into `tests/fixtures/articles/<id>/` and writes a `manifest.json` (url, fetch date, nav-markers); alter titles mechanically on save.

- [ ] **Step 2: Run it** for all extract sources; **Step 3: fill `data/extract-overrides.ts`** until the loop test passes for every source; sources that cannot pass become `external` candidates — record them in the report for the next U15 review (do not change tiers here).

- [ ] **Step 4: Run** `npm run test` — PASS. **Step 5: Commit** `test: per-site extraction fixtures and overrides`.

---

### Task 20: Accessibility, performance budgets, Playwright smoke

**Files:**
- Create: `tests/e2e/smoke.spec.ts`, `playwright.config.ts`, `docs/phase1-exit.md`
- Modify: components/pages as the audits demand

**Interfaces:**
- Consumes: everything; runs against a production build with the committed sample snapshot fixture (Task 7 output saved as `tests/fixtures/sample-snapshot/`, copied to `public/data/` for the e2e run — never committed at runtime).

- [ ] **Step 1: Playwright smoke** — three flows: (a) homepage renders all §10.1 sections in order and the story overlay opens/closes; (b) shelf filter by search text narrows rows; (c) a `/read` URL with a bad host returns the summary card / 404, and a valid `full` item renders the article with attribution link.

- [ ] **Step 2: Run** — expected FAIL where flows are broken; fix pages until PASS.

- [ ] **Step 3: Budgets and a11y pass** — measure: ≤ 150 KB gzipped JS first load, LCP ≤ 2.5 s (mid-range 4G profile), CLS < 0.05; axe-style manual pass: landmarks, keyboard-only walk of home→shelf→outlet→reader, visible focus, AA contrast in both themes, `lang="bn"` on Bangla runs. Fix and record results in `docs/phase1-exit.md`.

- [ ] **Step 4: Commit** `feat: e2e smoke, accessibility and performance pass (phase 1 exit)`.

---

## Phase 1 exit / what comes next

- All tests green in CI; site live on `potrika-web.vercel.app` rebuilding hourly for two days unattended.
- **Next plan (Phase 2):** hand-rolled `public/sw.js` (SWR shell + last-50 reader cache), install hints, `/en` strings (the strings module is already keyed), site-wide search over `search-index.json`, Lighthouse ≥ 90 on all four axes.
