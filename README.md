# পত্রিকা — Potrika Web

[![CI](https://github.com/tamzidpeace/potrika-web/actions/workflows/ci.yml/badge.svg)](https://github.com/tamzidpeace/potrika-web/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

A Bangladeshi newspaper directory with ad-free reading, on the web.
Every hour the newest headlines of ~90 curated outlets are pulled, scored and
rebuilt into a static site — open it, see the hour's top news, read it without
ads, browse every paper.

Open source (MIT). Not a port of the Android app — a separate, web-native
product. Read [the design spec](docs/superpowers/specs/2026-11-28-potrika-web-design.md).

## বাংলায়

প্রতি ঘণ্টায় নির্বাচিত পত্রিকাগুলোর সর্বশেষ খবর এক জায়গায় — বিজ্ঞাপন ছাড়া পড়ার
সুবিধাসহ। ফিচার:

- **স্টোরি রেইল** — ঘণ্টার সেরা খবরগুলো ইনস্টাগ্রাম-স্টোরির মতো টল কার্ডে, ৭ সেকেন্ডে
  অটো-অ্যাডভান্স, পজ/প্লে ও আগের-পরের বাটনসহ ফুল-স্ক্রিন ভিউ
- **সার্ভার-সাইড রিডার** (`/read`) — নিউজ সাইটের বিজ্ঞাপন-বিহীন পড়ার ভিউ; সম্পূর্ণ
  আর্টিকেল সার্ভার থেকে পড়তে না দিলে শিরোনাম-সারাংশ কার্ড
- **পত্রিকার তাক** — ক্যাটাগরি অনুযায়ী সাজানো ~৯০টি পত্রিকা, প্রতিটির নিজস্ব পেজ
- **প্রিয় পত্রিকা** — তালিকা বানিয়ে রাখুন, হোমপেজ আপনার মতো সাজবে (শুধু localStorage)
- **৩-স্টেট থিম** — লাইট / ডার্ক / সিস্টেম, বাংলা আপেক্ষিক সময় ("১৩ মিনিট আগে")
- **কোনো ডাটাবেজ নেই** — প্রতি ঘণ্টায় সম্পূর্ণ স্ট্যাটিক রিবিল্ড

চালাতে হবে মাত্র দুই কমান্ড — `npm ci` তারপর `npm run dev`।

## Features

- Story rail of the hour's top headlines → full-screen story view with 7 s
  progress bars, pause/play, prev/next arrows
- Server-side ad-free reader at `/read` (Mozilla Readability) with strict
  nonce CSP, `noindex`, prev/next navigation and a related list
- Categorised paper shelf with outlet pages and real harvested logos
  (89 of 90 outlets carry their own logo)
- Favourite papers (localStorage only) with a personalised "আপনার তালিকা" section
- Light / dark / system theme, Bangla relative timestamps, fully responsive
- No database: hourly static rebuild; `GET /api/health` reports snapshot age

## Screenshots

| Home (light) | Home (dark) |
|---|---|
| ![Home — light theme](docs/screenshots/home-light.png) | ![Home — dark theme](docs/screenshots/home-dark.png) |
| **Story view** | **Ad-free reader** |
| ![Story overlay](docs/screenshots/story-overlay.png) | ![Reader](docs/screenshots/read.png) |
| **Paper shelf** | **Outlet page** |
| ![Papers](docs/screenshots/papers.png) | ![Outlet](docs/screenshots/outlet.png) |

## How it works

```
feeds ──(hourly)──▶ npm run snapshot ──▶ public/data/*.json (git-ignored)
                                              │
                                              ▼
                                    next build (static prerender)
                                              │
                                              ▼
                              Vercel CDN ── /read fetches & sanitises
                                            the article at request time
```

1. **Snapshot** — every feed is fetched with a 10 s timeout; a failing feed
   never fails the build. Outlets with no native feed use Bing News RSS
   (`site:` search); outlets behind Cloudflare bot protection are marked
   headline-only.
2. **Build** — pages prerender from the snapshot. Item ids hash the normalised
   article URL; feed links are scheme-gated against hostile feeds.
3. **Hourly rebuild** — two independent triggers (spec §7.1):
   - **Vercel schedule (primary)** — Vercel dashboard → the project →
     **Cron Jobs** → hourly → `GET https://potrika-web.vercel.app/api/refresh`
     with header `x-cron-secret: <CRON_SECRET>` (`CRON_SECRET` and
     `VERCEL_DEPLOY_HOOK_URL` live in the project's Environment Variables; the
     hook URL is created under Settings → Deploy Hooks).
   - **GitHub Actions fallback** —
     [.github/workflows/refresh.yml](.github/workflows/refresh.yml) pings the
     same endpoint hourly (plus manual `workflow_dispatch` runs). Add the
     `CRON_SECRET` repo secret so it can authenticate.

`GET /api/refresh` rejects anything without the exact secret (401), POSTs the
deploy hook, and never echoes secret values. `GET /api/health` always answers
200 with `{ generatedAt, failed: [{id, error}], ok }` — `ok:false` when the
snapshot is older than 3 hours. The Vercel config pins `ignoredBuildStep: null`:
builds are never skipped, or the hourly pull would silently stop.

## Quick start

```bash
npm ci
npm run dev        # http://localhost:3000
```

`npm run dev` reads `public/data/`; if it is missing (fresh clone) run
`npm run snapshot` first. `npm run build` does this automatically.

For the ad-free `/read` route the server fetches publisher pages at request
time — no extra setup needed.

## Scripts

| Script | What it does |
|---|---|
| `npm run dev` | Dev server (reads the current snapshot) |
| `npm run build` | Snapshot (fetch all feeds → static JSON) + `next build` |
| `npm run snapshot` | Pull all feeds into `public/data/` (git-ignored) |
| `npm run logos` | Harvest outlet logos into `public/logos/` (committed) |
| `npm run logos:fill` | Fill only the sources still missing a logo |
| `npm run brand` | Regenerate the dark-theme brand mark from the light one |
| `npm run icons` | Generate app icons + OG image with `sharp` |
| `npm test` | Vitest unit/component tests |
| `npm run lint` / `npm run typecheck` | ESLint / TypeScript |
| `npm run e2e` | Playwright smoke (9 checks; backs up your snapshot first and restores it after) |
| `npm run e2e:start` | What the smoke boots: sample snapshot → `next build` → `next start` |
| `npm run sample-snapshot` | Regenerate the committed sample fixture from a real snapshot |
| `npm run shots` | Capture the README screenshots into `docs/screenshots/` (needs a running prod server, `SHOT_BASE`) |
| `npm run reprobe` | Re-probe all outlet reachability (needs `BASE_URL`) |

## Project layout

```
src/app/(main)/       static pages: home, shelf, outlet, about (grouped routes)
src/app/(reader)/read ad-free reader — dynamic, private, strict nonce CSP
src/components/       Masthead, SectionNav, StoryRail, Footer, ThemeSwitch …
src/lib/              snapshot loading, extraction, sources, ui strings
scripts/              snapshot, logo harvest, brand mark, e2e prep/restore
public/logos/         outlet logos (committed, regenerated by scripts)
public/data/          hourly snapshot (git-ignored)
docs/                 design spec, exit checklists, harvest reports
tests/                vitest suites + playwright e2e + extraction fixtures
```

## Deploy (Vercel)

The checklist lives in [docs/phase0-exit.md](docs/phase0-exit.md): link the
repo, set `CRON_SECRET` + `VERCEL_DEPLOY_HOOK_URL`, create the dashboard cron,
add the Actions secret, deploy, then re-probe outlet tiers against the
production URL.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Short version: `npm ci`, add/adjust a
test, `npm test && npm run lint && npm run typecheck`, keep the ledger-style
commit messages. Bug reports with a URL + screenshot are the most useful
contributions right now.

## Disclaimer

All news content belongs to the respective publishers; logos are trademarks of
their owners. Every article links to its original. Potrika Web is a directory
and reader — it stores no articles, has no ads and no tracking. Publishers can
opt out — see [/about](https://potrika-web.vercel.app/about) on the site.

## License

[MIT](LICENSE) © The Potrika Web contributors
