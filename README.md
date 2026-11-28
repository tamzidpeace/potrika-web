# পত্রিকা — Potrika Web

A Bangladeshi newspaper directory with ad-free reading, on the web.
Every hour the newest headlines of ~85 curated outlets are pulled, scored and
rebuilt into a static site — open it, see the hour's top news, read it without
ads, browse every paper.

Open source (MIT). Not a port of the Android app — a separate, web-native
product. Read [the design spec](docs/superpowers/specs/2026-11-28-potrika-web-design.md).

## Run it

```bash
npm ci
npm run dev
```

That's it. `npm run build` also pulls every feed first (`npm run snapshot`) and
writes the static data files; a feed that fails never fails the build.

## বাংলায়

প্রতি ঘণ্টায় নির্বাচিত পত্রিকাগুলোর সর্বশেষ খবর এক জায়গায়, বিজ্ঞাপন ছাড়া পড়ার
সুবিধা। চালাতে হবে মাত্র দুই কমান্ড — `npm ci` তারপর `npm run dev`।

## Scripts

| Script | What it does |
|---|---|
| `npm run dev` | Dev server |
| `npm run build` | Snapshot (fetch feeds → static JSON) + `next build` |
| `npm run snapshot` | Pull all feeds into `public/data/` (git-ignored) |
| `npm run logos` | Harvest outlet logos into `public/logos/` (committed) |
| `npm run icons` | Generate app icons + OG image with `sharp` |
| `npm test` | Vitest unit/component tests |
| `npm run lint` / `npm run typecheck` | ESLint / TypeScript |
| `npm run e2e` | Playwright smoke |

## Hourly rebuild

The site never serves stale content silently: every hour a rebuild pulls all
feeds and redeploys. Two independent triggers do this (spec §7.1):

1. **Vercel schedule (primary)** — Vercel dashboard → the `potrika-web`
   project → **Cron Jobs** → hourly → `GET https://potrika-web.vercel.app/api/refresh`
   with header `x-cron-secret: <CRON_SECRET>` (`CRON_SECRET` and
   `VERCEL_DEPLOY_HOOK_URL` live in the project's Environment Variables; the
   hook URL is created under Settings → Deploy Hooks).
2. **GitHub Actions fallback** — [.github/workflows/refresh.yml](.github/workflows/refresh.yml)
   pings the same endpoint hourly (plus manual runs via `workflow_dispatch`).
   Add the `CRON_SECRET` repo secret (Settings → Secrets → Actions) so it can
   authenticate.

`GET /api/refresh` rejects anything without the exact secret (401), POSTs the
deploy hook, and never echoes secret values. `GET /api/health` always answers
200 with `{ generatedAt, failed: [{id, error}], ok }` — `ok:false` when the
snapshot is older than 3 hours. `vercel.json` pins `ignoredBuildStep: null`:
builds are never skipped, or the hourly pull would silently stop.

## Disclaimer

All news content belongs to the respective publishers; logos are trademarks of
their owners. Every article links to its original. Publishers can opt out —
see `/about` on the site.
