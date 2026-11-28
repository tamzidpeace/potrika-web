# Phase 0 exit — Potrika Web v1

Date: 2026-11-28 · Branch: `feature/phase-0-1` · Suite: 140 tests green · tc/lint clean

## What is done (Tasks 1–17 + 18 tooling)

- Full pipeline: feed → normalise → rank → snapshot (validated against real feeds,
  ~67/90 ok per hour; failures recorded in `meta.json`, never break the build)
- Pages: `/` (story rail, favourites, latest + chips, world, English, paper strip),
  `/papers` (categorised shelf + dual-name search), `/papers/<id>` (90 outlets),
  `/about`, `/read` (ad-free reader, strict nonce CSP, prev/next, related)
- APIs: `/api/refresh` (secret-gated deploy-hook trigger), `/api/health`
  (freshness + per-feed failures); GH Actions hourly fallback, README schedule docs
- Assets: harvested logos `public/logos/` (64/90 real, 26 monogram tiles),
  app icons + OG image
- Reader tiers validated from a local production run
  (`docs/vercel-reprobe-localhost3222-2026-11-28.json`); allowlist data bugs
  fixed (kishoralo + prothom-alo now allow their syndication domains)

## The one blocked step: first deploy (needs your Vercel login)

Vercel CLI here is logged out and `vercel login` is an interactive email-code
flow. Everything else is ready. The checklist:

```bash
npx vercel login                 # you: enter email, paste the code
npx vercel link                  # create/select project "potrika-web"
openssl rand -hex 32             # copy the output
npx vercel env add CRON_SECRET   # paste it (production + preview)
```

Dashboard (once):
1. Settings → Deploy Hooks → create `hourly` → copy the URL →
   `npx vercel env add VERCEL_DEPLOY_HOOK_URL`
   **Do not set an "Ignored Build Step" in Settings → Git** — deploy-hook
   deployments always build, and a dashboard skip rule would only endanger the
   git-integration deploys later. (There is deliberately no `vercel.json`;
   the earlier `ignoredBuildStep: null` key was not part of the schema.)
2. Settings → Cron Jobs → hourly → `GET https://potrika-web.vercel.app/api/refresh`
   with header `x-cron-secret: <CRON_SECRET>` (Vercel cron sends no custom
   headers on Hobby — the GH Actions fallback below covers that; alternatively
   keep the dashboard cron hitting the deploy hook URL directly).
3. Deploy: `npx vercel --prod` (Hobby: one production deployment per push is
   fine; git-integration comes later when the GitHub remote is added).

GitHub (after the repo is pushed and `main` exists):
- Settings → Secrets → Actions → `CRON_SECRET` — enables
  `.github/workflows/refresh.yml` (hourly ping fallback).

## Immediately after deploy

```bash
BASE_URL=https://potrika-web.vercel.app npm run reprobe
```

Apply the suggested tier corrections to the **probe file** (`data/2026-11-28-…probe.json`),
run `node scripts/convert-probe.mjs`, commit — that is the U15 contract: tiers
reflect what Vercel actually gets. Local-run suggestions (7 extracts → external)
are recorded in the localhost report but are **not** authoritative.

Then watch 2 days of hourly rebuilds: `curl -s https://potrika-web.vercel.app/api/health | jq '.ok'`
should stay `true` (fresh within 3 h) and `meta.json` feeds should hover ~67/90.

## Still open on this branch (before merge)

- ~~Final whole-branch review + one fix pass~~ — done 2026-11-28: reviewer
  verdict applied (CSP font/style/frame-ancestors, /read no-store instead of
  s-maxage, feed link scheme gate, favourites per plan U22, CI snapshot+e2e,
  `vercel.json` removed, `tsconfig.tsbuildinfo` untracked); then
  finishing-a-development-branch.
