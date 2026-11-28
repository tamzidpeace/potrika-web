# Design: Potrika Web (পত্রিকা)

**Date:** 2026-11-28
**Status:** **Approved by the user — 2026-11-28.** Answers to §17 recorded there; new decisions added as U13–U19 in §2. Next step after the UI design (U17): `superpowers:writing-plans`.
**Repo:** `tamzidpeace/potrika-web` (new, public, MIT) — a separate project from the Android app `tamzidpeace/potrika`
**Product name:** পত্রিকা (Potrika). "Potrika Web" is only the repo/project name.

---

## 1. Intent

Potrika is a Bangladeshi newspaper directory with ad-free reading, built as an
Android app. It lives at app level: only people who install it can use it. This
project turns it into a **web + PWA** product so anyone can open it in a browser.

It is **not a port**. The Android app's screens and feature set are not copied.
The web app gets its own, web-native design, a much smaller curated set of
newspapers, and one job done well:

> Open the site → see the hour's top news → read it without ads → browse all the
> newspapers.

Good ideas that come out of this project may be adopted back into the Android
app later; nothing is shared at the code level.

The old Laravel backend (`potrika-backend`) is not used. The Android project
retired it in July 2026 in favour of an on-device design, and hosting PHP +
PostgreSQL + Redis would also break the free-hosting constraint (U1, U3).

Secondary purpose: it is a showcase for the `@curious-arafat` channel (idea
#351 in the Notion ideas bank).

## 2. What the user decided (theirs)

| # | Decision |
|---|---|
| U1 | Web + PWA version of Potrika, hosted on **GitHub Pages or Vercel** |
| U2 | Any tech may be used ("no tech barrier"); pick the best |
| U3 | Any database must be **free and open source** |
| U4 | **No push notifications** |
| U5 | The site **pulls the latest news every hour** |
| U6 | Investigate blocking ads "the way Brave does" |
| U7 | **Do not clone the mobile app.** New, web-style design; "do everything anew" |
| U8 | **Far fewer newspapers**: the most popular **30–50 Bangladeshi outlets or fewer**; **no local (district) papers**; international: only the most popular outlets |
| U9 | Purpose: **a homepage with the top news (readable), and all the newspapers visible** |
| U10 | Separate application in a **separate repo named "Potrika Web"**; the product is still called **পত্রিকা** |
| U11 | **Open source** |
| U12 | Go through Superpowers: research → brainstorm → spec → plan |
| U13 | Name it "just potrika". The preferred domain `potrika.vercel.app` is **already taken** (checked 2026-11-28 — it serves someone else's site), so v1 deploys at `potrika-web.vercel.app`; a custom domain comes with the later hosting upgrade |
| U14 | (P1: **yes**) The reader may show the **full article text**, attribution and link intact |
| U15 | (P2: approved, with amendments) **Prefer outlets that actually work** — a paper that cannot be fetched is not kept just for its name; and newspapers must be **grouped/categorised** in the UI |
| U16 | (P3: **yes**) Licence is **MIT** |
| U17 | (P4: **yes**) The **full site's UI is designed first** — mockups approved **before the implementation plan is written**; **mobile responsive is a hard requirement**; take inspiration from Mobbin, Dribbble, Envato and similar products to ours |
| U18 | This is **v1, the free and open-source version**. A real database, push notifications and everything else such sites have come later, **if the site becomes popular**. Do not compress the design to squeeze free tiers — hosting will be upgraded when needed |
| U19 | Future vision (v2+, not v1): users can **add their own newspapers** — local papers too — via RSS feed, scraping or any mechanism we build; Potrika becomes a **platform** where people read news from the papers they choose |
| U20 | (design review, 2026-11-28) **Every news item gets a small thumbnail beside it** — "থাম্বনেইল ছাড়া নিউজ দিয়ে লাভ নেই" — on the homepage, favourites, latest, world, English and the outlet page alike |
| U21 | The homepage needs a **category-wise filter** (জাতীয় / অর্থনীতি / খেলা / বিশ্ব / প্রযুক্তি …) |
| U22 | **Favourite papers + personalization**: a default favourites list exists, the visitor can edit it, and the homepage arranges itself around those papers |
| U23 | The lead becomes a **carousel**: the hour's top 5–10 stories shown one after another, each staying 5–10 seconds, cycling on — **superseded in round 2 by the story rail (U30)** |
| U24 | A **manual refresh** option on top of the hourly automatic refresh |
| U25 | Round-1 review verdict: **colour theme and the design direction are approved**; v2 mockups carry the U20–U24 additions |
| U26 | (round 2, 2026-11-28) The theme toggle is an **icon switch with three states — light / dark / system**; the choice persists in `localStorage`, and "system" follows `prefers-color-scheme` live |
| U27 | The masthead uses **the Potrika app's own logo** — the folded-newspaper P mark from the Flutter app's assets (`assets/logo.png`), cropped to a transparent mark: navy in light mode, warm-cream in dark |
| U28 | The reader page gets **prev/next news navigation** — floating side arrows on desktop, "আগের/পরের খবর" cards at the bottom, and keyboard ←/→ — so reading flows on without going back to the homepage |
| U29 | Below the reader article: a **related-news mini list** (small thumbnails), so the visitor either picks from it or walks on with prev/next |
| U30 | Round-2 verdict: **the hero carousel is replaced by a story rail** (Facebook/Instagram-stories style, the user's idea) — top stories as tappable tall cards opening an immersive full-screen story view with progress bars; 7 s auto-advance inside the overlay only, disabled under `prefers-reduced-motion`. Supersedes the carousel form of U23 |

## 3. Goals, non-goals, anti-goals

**Goals (v1)**
1. One homepage with the top news of the last hours, in Bangla and English, each item readable.
2. A shelf of all curated newspapers, searchable and filterable, each with its latest headlines and a link to the official site.
3. Headlines refresh every hour, automatically, with no one visiting.
4. Ad-free reading of articles inside the site (the "reader").
5. Installable PWA; opens offline with the last-seen headlines.
6. Bengali-first typography; light/dark; fast; crawlable.
7. Runs entirely on free tiers with **no database**.
8. Public open-source repo a stranger can run with two commands.

**Non-goals (v1)**
- Push notifications, accounts, login, cloud sync.
- Local/district papers, or the app's 412-source registry.
- Copying the app's UI, tabs, settings or "Pro" label.
- Blocking ads *inside* the publisher's own page (see §6 for why).
- Comments, reactions, server-side user state.
- Full-text search or an article archive.
- Monetisation, payments, ads of our own.
- Native apps, Flutter Web.
- Paywall bypass.

**Anti-goals (a failure even if it technically works)**
- Looks or behaves like a stretched phone app (bottom tab bar, app chrome).
- Publisher pages shown in iframes that are blank or blocked.
- Articles republished without clear attribution, or outranking the publisher in search.
- The core flow depending on a paid service or on an undocumented Google endpoint.
- Bengali text with broken conjuncts, missing glyphs or Latin-only fonts.
- A multi-megabyte first load.
- A blank or broken homepage when a few feeds fail.

**Post-v1 roadmap (U18, U19) — recorded here so it stays out of v1:**
- Real database, push notifications, accounts — the things news sites usually have, added when the site earns them.
- User-submitted newspapers: anyone adds a paper (including local ones) by RSS feed, or through scraping/extraction algorithms we build — Potrika as a platform for reading the papers *you* choose.
- Custom domain and paid hosting.

## 4. Constraints

All plan figures below were checked against Vercel's documentation on 2026-11-28.

**Vercel Hobby plan**
- Non-commercial use only; no Git-organisation repos. Fine for a personal open-source project.
- **CDN requests: 1,000,000 per month.** Static files and functions both count. With 10–15 requests per page load that is roughly 60,000–100,000 visits a month. Publisher-hosted images do not count.
- Fast Data Transfer 100 GB; Function invocations 1,000,000 and **4 CPU-hours** per month.
- **Cache and ISR: 1 M read units and 200,000 write units per month** (a unit is 8 KB). Caching 75 feeds an hour would need about 340,000 write units a month — over the limit.
- **100 deployments per day.** Builds are included.
- Image Optimization: **5,000 transformations per month**; beyond that images return 402.
- Exceeding any quota is not charged; the feature is paused until the period resets.
- Hourly schedules are possible on the newer "Schedules" product (beta, most frequent every 15 min, ±15 min jitter). The legacy cron product allows once a day on Hobby.

**Technical**
- Browsers cannot fetch RSS feeds cross-origin: only 2 of 48 probed feeds send `Access-Control-Allow-Origin`. **All feed and article fetching happens server-side**, so GitHub Pages alone cannot host this.
- Newspaper sites increasingly sit behind Cloudflare bot protection (§9).
- Content is third-party and copyrighted; newspaper logos are trademarks of their owners.

## 5. Sizing

This is **a project with a written design**. Estimated effort for one person
with a full-time job: about 3–5 weeks of evening sessions (≈ 15–20 sessions) —
first the **UI design phase** (mockups, per U17), then the three build phases
(§15). POC work (feeds, extraction) may proceed in parallel before the design is
final, as the user allowed.

## 6. The one answer that shapes everything: ad-free reading

**Question (U6): can a website block ads the way Brave does? No.**

Verified facts (sources in §18.3):
- Brave Shields blocks inside the browser: filter lists (EasyList, EasyPrivacy, uBlock lists, Brave's own) are matched by the Rust engine `adblock` — "processed natively, deep within the browser's network stack" — plus cosmetic CSS and scriptlets.
- A web page has no hook into that. The same-origin policy blocks any access to a cross-origin iframe's DOM; a service worker only controls same-origin pages. The `csp` attribute on `<iframe>` exists only in Chrome/Edge, is not in the HTML standard, and is not a dependable tool. `<iframe sandbox>` without scripts kills the site along with its ads.
- The only real "Brave-style" route on the web is a **browser extension** (Manifest V3 `declarativeNetRequest`). No Bangladesh/Bangla-specific filter list exists in Brave's, uBlock's or AdGuard's catalogues, so it would rely on generic lists.
- Most flagship BD papers forbid framing anyway (only 5 of 21 are embeddable).

**Decision [B]: give users the *result* of Brave, not the mechanism.** The
reader fetches the article server-side, extracts the article, strips everything
else and renders it on our own page. No publisher ad script, tracker or popup
is ever loaded, because the publisher's page is never executed. This works even
for sites that forbid iframes, is identical in every browser, and is how reader
modes work (Firefox Reader View uses the same `@mozilla/readability` library).

Where extraction cannot work (the publisher blocks servers, or renders only in
the browser), the item shows as a headline or summary card with a prominent link
that opens the publisher's page in a new tab.

An optional companion extension for the original sites is a possible Phase 3
project, not part of v1.

## 7. Architecture

**Stack [B] — chosen to match what the user already uses.** Their latest web
project (`hawa-aqi`, Nov 2026) is Next.js 15 App Router + React 19 + TypeScript,
static/ISR pages for SEO, `app/manifest.ts`, npm, a hand-rolled service worker,
`sharp` scripts for icons, deployed on Vercel. Potrika Web follows the same
line on the current Next.js version.

| Concern | Choice | Why |
|---|---|---|
| Framework | Next.js (App Router, TypeScript, React 19) | Same toolchain as the user's other web project; static generation, API routes and one deploy |
| Hosting | Vercel Hobby | U1; server-side fetch needed; user already deploys there |
| Database | **None** | U3 satisfied by not needing one. The hour's headlines are static files. If history/search is added later, the default candidate is Turso/libSQL (open source, free plan) |
| Package manager | npm | Same as the user's other web project |
| Feed parsing | `feedsmith` (RSS/Atom); news sitemaps with `fast-xml-parser` | `rss-parser` is unmaintained since 2023 |
| Reader | `linkedom` + `@mozilla/readability` 0.6.0, sanitised with `sanitize-html` 2.18.2 | Light (no jsdom), battle-tested, DOM-free sanitizer works in Node |
| Fonts | Noto Serif Bengali (headlines), Noto Sans Bengali (UI), self-hosted via `next/font` | OFL licence; full Bangla coverage; same approach as the user's other project |
| PWA | `app/manifest.ts` + hand-rolled `public/sw.js` | Same approach as the user's other project; no extra dependency |
| Images | `sharp` at build time for our own logos and icons; plain `<img>` for publisher thumbnails | Vercel's image quota (5,000/month) cannot cover ~1,000+ thumbnails an hour |
| Tests | Vitest + Testing Library; Playwright smoke | Tests are mandatory for logic in the user's app repo; the rule carries over |
| CI | GitHub Actions: lint, typecheck, test, build | Open-source hygiene |
| Licence | MIT | The user's other open-source repos use MIT |

Exact library versions and exact Next.js APIs are left to the plan.

### 7.1 The site is rebuilt every hour

```
 every hour ──► Vercel schedule ──► GET /api/refresh ──► deploy hook
                                                           │
        build (2–3 min): pull every feed ──► normalise ──► static JSON
                                                           │
                                     static pages ──► new production deployment
 browsers ──(CDN only, no function runs)──► pages + JSON
 click ──► /read ──(function)──► article HTML from the snapshot,
                                  or page fetch ──► extract ──► sanitise ──► render
```

- **Snapshot script.** `scripts/build-snapshot.mjs` runs before `next build`. It fetches every feed (8 at a time, 10 s timeout each), parses, normalises and writes:
  - `public/data/snapshot.json` — compact items for every source: **at most 20 items per outlet**, each with title, link, time, summary (**≤ 200 characters**), **image** (feed image, when it has one), **topic tag** (§10.1 lexicon) and source. Used at build time only; browsers never download it;
  - `public/data/full/<id>.json` — for `full` sources only, the article HTML taken from the feed, already sanitised;
  - `public/data/meta.json` — `generatedAt` and the status of every feed;
  - `public/data/search-index.json` — titles, outlets and links only, for the client-side search; loaded lazily when the user opens search.
- **Static pages.** `next build` generates `/`, `/papers` and every `/papers/[id]` from these files. Visitors get them straight from the CDN; no function runs for a page view.
- **Hourly trigger.** The Vercel schedule calls `GET /api/refresh`, which calls a Vercel deploy hook (a secret URL). That is 24 deployments a day against a limit of 100.
- **Failure handling.** A feed that fails at build time is recorded as failed in `meta.json` and skipped; the build never fails because of a feed. If a build fails, the previous deployment keeps serving. `/api/health` shows `generatedAt` and the failed list. If the snapshot is older than 3 hours, the homepage says so in one quiet line.
- **Why this and not caching feeds at runtime.** Hourly cache writes for ~75 feeds would exceed the Hobby write quota (§4), after which caching is paused for the rest of the month. A build writes nothing to the cache, serves pages from the CDN, and uses no function time for page views.
- **Fallback if Phase 0 shows hourly rebuilds are impractical** (too slow, or hook-triggered builds get skipped): the same pipeline runs as the scheduled function and writes compact entries to Vercel's runtime cache (under 200 write units an hour at the caps above, i.e. under 145,000 a month), and pages revalidate every 15 minutes. Nothing else in this design changes. Per U18 this fallback exists so v1 runs free, not as a reason to over-engineer: if free limits ever bite, the user upgrades hosting rather than shrinking the product.
- **Local development.** `npm run snapshot` writes the same files into a git-ignored folder. Tests use fixtures.

### 7.2 The reader is the only dynamic part

`/read` is a function (§10.3). It reads the snapshot files the same way a
browser would, over HTTP from the site's own origin (they are CDN-cached), or
from a bundled copy — the builder picks one. For `extract` sources it caches the
**extracted result** per article URL for 15 minutes (10–30 KB each), never the
raw page, so even a busy month stays far inside the cache quota. If an article
is no longer in the current snapshot (the site was rebuilt meanwhile), the
reader shows the summary card with the outbound link instead of an error.

## 8. Sources: a curated list, with capability tiers

The app's registry has 412 sources. The web app ships **about 85**: 49
Bangladeshi outlets (plus 4 optional) and about 35 international ones, chosen by
measured popularity (U8).

The raw probe results for every outlet below — feed URL and kind, item counts,
allowed hosts, a tested article URL, aggregator coverage, caveats — are in
`data/2026-11-28-potrika-web-source-probe.json` next to this document. Building
`data/sources.ts` in Phase 0 is a conversion of that file, not a new discovery.
Per U15, preference goes to outlets that work: a paper with nothing fetchable
stays on the shelf only while nothing better exists, and can be swapped out.
Per-site extraction selectors were not captured; they are found in Phase 1 with
fixtures.

**Popularity data.** Similarweb has no Bangladesh ranking. The BD order below
uses Semrush's estimated monthly visits from Bangladesh (October 2026) — good
for order, not for absolute numbers. Somoy TV and Jamuna TV are missing from
that source but are added as leading TV news brands.

**Capability tiers** (verified by probing every site on 2026-11-28; §9):

| Tier | What we can offer | How |
|---|---|---|
| **R — Reader** | Full article, ad-free, on our page | `full`: the feed carries the article HTML. `extract`: the page can be fetched and the article extracted |
| **H — Headlines** | Headlines (+ summary/image when the feed has them); item opens the publisher's site in a new tab | Native feed or news sitemap exists, but the page blocks servers or is not extractable |
| **A — Aggregator** | Headlines only (no image); external link | No native feed reachable. Headlines come from Bing News RSS (links resolvable) or Google News RSS |
| **— Shelf only** | Logo, name, link to the official site | Nothing can be fetched |

### 8.1 Bangladesh — Bangla outlets

| Outlet | Semrush visits (Oct 2026) | Feed | Tier |
|---|---|---|---|
| Prothom Alo প্রথম আলো | 6.83 M | RSS, 71 items, full HTML, images | **R (full)** |
| bdnews24 (Bangla + English) | 5.31 M | News sitemap, 138 URLs | **R (extract)** |
| Dhaka Post ঢাকা পোস্ট | 4.66 M | none reachable (Cloudflare) | A |
| Jago News যাগো নিউজ | 2.37 M | RSS, 100 items, no text/images | H |
| Manab Zamin মানবজমিন | 2.30 M | none reachable | A |
| Jugantor যুগান্তর | 2.24 M | News sitemap, 500 URLs | H |
| The Daily Ittefaq ইত্তেফাক | 2.00 M | RSS, 100 items, images | **R (extract)** |
| Kaler Kantho কালের কণ্ঠ | 1.42 M | none reachable (Cloudflare) | A |
| News24 নিউজ২৪ | 1.31 M | RSS, 55 items | H (extraction attempted) |
| Bangladesh Pratidin বাংলাদেশ প্রতিদিন | 1.29 M | none reachable (Cloudflare) | A |
| Banglanews24 বাংলানিউজ২৪ | 1.15 M | none reachable (Cloudflare) | A |
| Samakal সমকাল | 1.09 M | RSS, 100 items, full HTML, images | **R (full)** |
| Daily Inqilab ইনকিলাব | 0.80 M | News sitemap | **R (extract)** |
| Kalbela কালবেলা | 0.76 M | none reachable (Cloudflare) | A |
| Naya Diganta নয়াদিগন্ত | 0.69 M | none reachable | A |
| Ajker Patrika আজকের পত্রিকা | 0.57 M | RSS, 20 items, images | **R (extract)** |
| Bangla Tribune বাংলা ট্রিবিউন | 0.52 M | RSS, 100 items, images | **R (extract)** |
| Amader Shomoy আমাদের সময় | 0.35 M + 0.24 M | none reachable | A |
| Desh Rupantor দেশ রূপান্তর | 0.32 M | RSS, 100 items, images | **R (extract)** |
| Kishor Alo কিশোর আলো | 0.24 M | RSS, 69 items, full HTML | **R (full)** |
| Protidiner Bangladesh প্রতিদিনের বাংলাদেশ | 0.20 M | News sitemap, 500 URLs | **R (extract)** |
| BD24Live (Bangla + English) | 0.14 M | RSS, full HTML | **R (full)** |
| Bhorer Kagoj ভোরের কাগজ | not ranked | News sitemap | **R (extract)** |
| Sarabangla সারাবাংলা | not ranked | RSS, full HTML (`sarabangla.net`) | **R (full)** |
| Amar Sangbad আমার সংবাদ *(optional)* | 0.14 M | News sitemap, 50 URLs | R (extract) |
| Orthosongbad অর্থসংবাদ *(optional)* | not ranked | RSS, 10 items | R (extract) |
| Dainik Bangla দৈনিক বাংলা *(optional)* | not ranked | News sitemap | R (extract) |
| Daily Bangladesh *(optional)* | not ranked | RSS, 10 items, images | R (extract) |
| Janakantha জনকণ্ঠ, Bonik Barta বণিক বার্তা, Barta24 বার্তা২৪ | not ranked | none | Shelf only |

Left out although ranked high, because they are niche (education, share market) and have no feed: The Daily Campus, Share News 24, Dainik Shiksha, Ekhon TV. They can be added as shelf-only entries on request.

### 8.2 Bangladesh — TV news

| Outlet | Semrush visits | Feed | Tier |
|---|---|---|---|
| RTV | 0.56 M | none reachable | A |
| Channel 24 | 0.51 M | News sitemap, 500 URLs | H |
| NTV | 0.42 M | RSS, 10 items, long summaries | H (rich summary) |
| Ekattor TV একাত্তর | not ranked | RSS, 100 items, images | **R (extract)** |
| Ekushey TV একুশে | not ranked | none reachable | A |
| Channel i চ্যানেল আই | not ranked | RSS, 30 items | **R (extract)** |
| DBC News | not ranked | none reachable | A |
| Desh TV | not ranked | News sitemap | H |
| Somoy TV সময়, Jamuna TV যমুনা | not ranked | none reachable (Cloudflare) | Shelf only |

### 8.3 Bangladesh — English, and Bangla services of international broadcasters

| Outlet | Semrush visits | Feed | Tier |
|---|---|---|---|
| The Daily Star | 1.05 M | RSS, 10 items | **R (extract)** |
| The Business Standard | 0.87 M | RSS, 10 items, long summaries | **R (extract)** |
| Dhaka Tribune | 0.25 M | RSS, 100 items, images | **R (extract)** |
| The Financial Express | 0.20 M | none reachable | A |
| New Age | 0.18 M | none reachable | A |
| The Daily Observer | 0.16 M | RSS, 15 items, images | H |
| Daily Sun | 0.08 M | none reachable | A |
| BSS, UNB (news agencies) | not ranked | none reachable | A |
| BBC Bangla বিবিসি বাংলা | not ranked | RSS, 13 items, images | **R (extract)** |
| DW Bangla ডয়চে ভেলে | not ranked | News sitemap | **R (extract)** |
| VOA Bangla ভিওএ বাংলা | not ranked | RSS, 20 items, summaries, images | H |

### 8.4 International (most popular, with a working feed)

| Outlet | Feed | Tier |
|---|---|---|
| BBC News | RSS, 34 items, images | **R** (page fetch to verify at plan time) |
| CNN | RSS, 69 items, images | **R (extract)**; CNN is metered in some regions |
| The New York Times | RSS, 17 items, images | H (metered; page blocks servers) |
| The Guardian | RSS (403 from Dhaka; verify from Vercel) | **R** (verify at plan time) |
| Reuters | no feed; site returns 401 | A, or drop |
| Al Jazeera | RSS, 25 items | **R (extract)** |
| TIME | RSS, full HTML | **R (full)** |
| Axios | RSS, full HTML | **R (full)** |
| Fox News | RSS, full HTML | **R (full)** |
| NPR | RSS | **R (extract)** |
| The Independent (UK) | RSS | **R (extract)** |
| DW | RSS | **R (extract)** |
| The Economist, The Atlantic, South China Morning Post | RSS/Atom | H (metered; pages block servers) |
| Indian Express, Dawn, CNA | RSS; Dawn carries full HTML | **R** (verified) |
| Times of India, The Hindu, Hindustan Times | RSS | **R** (page fetch to verify at plan time) |
| NDTV | RSS, full HTML field but text-poor | H (page blocks servers) |
| TechCrunch, The Verge, WIRED, TechRadar, Ars Technica | RSS/Atom; TechRadar and Ars carry full HTML | **R** |
| Scientific American, Live Science, Popular Science, Quanta, Aeon | RSS; Live Science and Popular Science carry full HTML | **R** |
| Nature | RSS, text-poor | H |
| ESPNcricinfo | RSS | H |
| Sky Sports, CBS Sports | news sitemap / RSS | **R (extract)** |
| BBC Sport | RSS | **R** (page fetch to verify at plan time) |

**Flagship outlets (tier 1, lead placement)** [B]: Prothom Alo, bdnews24, Dhaka
Post, Jago News, Manab Zamin, Jugantor, Ittefaq, Kaler Kantho, Bangladesh
Pratidin, Samakal, The Daily Star, The Business Standard, Dhaka Tribune, BBC
Bangla; internationally BBC News, CNN, The New York Times, The Guardian, Reuters,
Al Jazeera. The field is in the data file (`tier`).

**The list is the user's to edit.** It lives in one file (`data/sources.ts`).
Adding or removing an outlet is a one-line change.

**Source record** [B]:

```ts
type FeedKind = 'rss' | 'atom' | 'sitemap' | 'bing-news' | 'google-news';
type ReaderTier = 'full' | 'extract' | 'external';

interface Source {
  id: string;            // stable slug
  name: string;          // Latin name
  nameBn?: string;       // Bangla name
  lang: 'bn' | 'en';
  region: 'bd' | 'intl';
  kind: 'daily' | 'online' | 'tv' | 'agency' | 'magazine' | 'international';
  tier: 1 | 2;           // 1 = flagship, gets lead placement
  website: string;
  hosts: string[];       // domains the reader may fetch for this source
  feed?: { kind: FeedKind; url: string };   // omitted for shelf-only sources
  reader: ReaderTier;    // best verified capability
  logo?: string;
}
```

Notes:
- `hosts` is a list because feeds often link to another host than the site (BBC's feed links to `bbc.co.uk`, not `bbc.com`).
- Aggregator links: Bing News RSS carries the publisher URL in its `url=` query parameter, so no request is needed to resolve it (verified: 12 items each for 16 BD outlets). Google News RSS gives ~100 items per site but its links are a JS interstitial; decoding them relies on an undocumented endpoint, so Google items stay **external links** and Bing is preferred.
- Titles are cleaned of trailing `" - Paper name"`; dates from aggregators are treated as unreliable.

## 9. What the probe found (and what it means)

Probed on 2026-11-28 from Dhaka with plain HTTP clients and, for blocked sites, headless Chrome. Vercel builds and functions run overseas, so every tier is re-verified **from the deployment** as the first task of the plan (§15).

| Finding | Consequence |
|---|---|
| Only 2 of 48 feeds allow cross-origin browser access | Server-side fetching is mandatory; GitHub Pages alone is out |
| 24 BD outlets can be read in full server-side, incl. Prothom Alo, Samakal, Ittefaq, Daily Star, TBS, Dhaka Tribune, BBC Bangla | The reader is real for most of the top list |
| Prothom Alo and Samakal's feeds carry the whole article | No page fetch needed for the #1 paper and a top-10 paper |
| **Kaler Kantho, Bangladesh Pratidin, Dhaka Post, Kalbela, Banglanews24, Somoy TV, Jamuna TV sit behind Cloudflare bot protection** — even headless Chrome gets "Just a moment…" | These popular outlets can only be headlines (via aggregators) or shelf entries. This cannot be engineered around |
| Jago News, Jugantor return 403 for article pages while their feeds work | Headline tier |
| Native feeds exist that the app did not know about (Bangla Tribune, Ekattor, Kishor Alo, BD24Live, Sarabangla) | The web list is better fed than the app's |
| Bing News RSS resolves to real publisher URLs; Google News does not | Bing is the aggregator fallback |
| Feed item hosts differ from site hosts (BBC) | Per-source host allowlist |
| Only 72 of the app's 412 logo URLs return an image | Build-time logo pipeline (§12) |
| Vercel image quota is 5,000/month | No Vercel image optimisation for publisher thumbnails |
| Vercel cache writes are capped at 200,000 units a month | Hourly rebuild with static data instead of runtime feed caching (§7.1) |

## 10. Pages and behaviour

Routes use English slugs. **The UI language is part of the route** [B]: `/` and
its sub-pages are Bangla; the same pages under `/en` are English. The switch is
a plain link, so both versions are static and there is no flash of the wrong
language.

| Route | Purpose | Indexable |
|---|---|---|
| `/` (and `/en`) | Homepage: today's top news, then sections, then the shelf strip | yes |
| `/papers` (and `/en/papers`) | Shelf of all sources; filters by kind (দৈনিক / অনলাইন / টিভি / আন্তর্জাতিক …), language, and search by either name | yes |
| `/papers/[id]` | One outlet: masthead, link to the official site, its latest headlines | yes |
| `/read` | Reader for one article (`?src=<id>&u=<url>&lang=`); falls back to a summary card | **no** (`noindex` + canonical → original) |
| `/about` | How it works, where data comes from, disclaimer, opt-out for publishers, repo link | yes |
| `/api/refresh`, `/api/health` | Hourly trigger; health summary (`generatedAt`, failed feeds) | no |

Times are shown in the visitor's local time zone; the masthead date uses Asia/Dhaka. [B]

### 10.1 Homepage

Order, top to bottom (v3, after the 2026-11-28 reviews — U20–U24, U26–U30):
1. **Masthead**: **the Potrika app's logo mark (U27)** beside the পত্রিকা wordmark, today's date (Gregorian and Bengali calendar), "সংবাদ সংগৃহীত ৩:০০ অপরাহ্ন", a **manual-refresh button** beside it (U24 — refetches the newest static snapshot from the CDN; shows when it was last checked; no function runs), and a link to the other UI language. The topline carries the **three-state theme switch (U26: light / dark / system icons)**.
2. **আজকের প্রধান খবর — a story rail (U30)**: the hour's top ~8 scored stories as a horizontally scrollable row of tall (9:15) tappable cards — feed image with the paper's logo chip and a short headline on a gradient. Tapping opens an **immersive full-screen story view**: segmented progress bars (each segment 7 s), the paper, time, big image, headline and a 2–3 sentence brief, then "পুরো খবর পড়ুন". Inside the overlay: tap right = next, tap left = previous, ←/→ keys, Esc or ✕ closes; auto-advance is disabled under `prefers-reduced-motion`. Pure client-side over the static snapshot.
3. **প্রিয় পত্রিকার খবর (U22)**: items from the visitor's favourite papers, with the favourites panel (default list: প্রথম আলো, সমকাল, The Daily Star, BBC Bangla; star toggles; "সব পত্রিকা থেকে যোগ করুন"). Favourites live in **localStorage only** — no accounts, nothing sent to a server.
4. **সর্বশেষ** — the newest 18 stories with **category chips above** (U21: সব / জাতীয় / অর্থনীতি / খেলা / বিশ্ব / প্রযুক্তি) filtering the list client-side.
5. **বিশ্ব** — Bangla services of international broadcasters plus top international stories.
6. **English** — BD English outlets and international outlets. In the English UI this section moves up.
7. **সব পত্রিকা** — a strip of logos (each with a star toggle) leading to the shelf.
8. Footer: disclaimer, "made open source", opt-out link.

**Every item on every list carries a thumbnail (U20)**: the feed's image when the feed provides one, otherwise that paper's committed logo tile — a bare text row is never rendered.

**How "top" is decided** [B] — deterministic and explainable, no analytics:

```
score = tierWeight (flagship 1.0, others 0.6)
      × freshness   (1.0 at ≤ 2 h, falling to 0.35 at 24 h; undated 0.6)
      × position    (feed rank 1–3: 1.0; 4–8: 0.85; else 0.7)
      × readerBonus (full/extract 1.0, headlines 0.8, external 0.6)
```

- Near-identical titles within one language are merged; the best-scored copy is shown with "একই খবর: X, Y".
- No paper gets more than 3 of the first 12 slots or 5 on the whole page.
- Aggregator-tier items never lead the carousel; they appear in compact lists with an external-link mark.
- **Category tags** (behind the U21 chips) are assigned at build time by a deterministic keyword lexicon per language (খেলা, অর্থনীতি, প্রযুক্তি, …) plus the source's own feed section metadata when present, and "বিশ্ব" for the international services; unmatched items stay general. No classifier, no surprises [B].
- **Favourite boost (U22)**: on the client, items from the visitor's favourite papers get ×1.3 inside the favourites section only; the published HTML order stays neutral so first paint and SEO do not depend on client state.

### 10.2 Shelf and outlet page
The shelf is **organised in category groups** (U15): বাংলা দৈনিক ও অনলাইন ·
ইংরেজি পত্রিকা · টিভি ও নিউজ চ্যানেল · ম্যাগাজিন · আন্তর্জাতিক. The groups are
derived from the source record's `kind` + `region` + `lang` fields — no extra
data. The kind/language filters and search sit above the groups; the mobile
layout turns them into horizontally scrollable chips.
- Cards: logo (or monogram), Latin name, Bangla name, kind, language, and a small capability cue (পড়া যাবে / শুধু শিরোনাম / বাইরে).
- Each card has two actions: "খবর" (outlet page) and the official site (new tab).
- Outlet page lists that outlet's newest items, each showing time and a cue for what a click does ("পড়ুন" vs "বাইরে ↗").
- Shelf-only outlets show only the official link.

### 10.3 Reader (`/read`)
1. Validate: `u` must be http(s) and its host must be in that source's `hosts`; otherwise 404. This also prevents the endpoint being used as an open proxy.
2. `full` sources: `u` must match an item in that source's part of the snapshot; then take the article HTML from the snapshot. If it does not match, show the summary card.
3. `extract`: fetch the page (10 s timeout, at most 3 redirects, final host still in `hosts`), extract with Readability plus per-site overrides (a content selector and a remove-list), and if at least ~250 characters are found, render it.
4. Otherwise, and for `external` sources, show the **summary card**: title, outlet, time, feed summary, image if any, and a prominent "মূল সাইটে পড়ুন ↗". Items with neither text nor image link straight out.
5. Every reader page: outlet logo and name, publish time, headline, byline, hero image, body, and a fixed "মূল খবর" link. Closing note: the article is copyright of the publisher.
6. **Continue reading (U28, U29)**: floating prev/next arrows at the viewport edges on desktop (hidden on mobile, where the bottom cards carry navigation), ←/→ keyboard navigation, and "আগের খবর / পরের খবর" cards under the article; below them a **related list** of ~4 small thumbnail items (same topic tag / same outlet cluster). Prev/next and related come from the snapshot's ordering — no server logic.
7. Cached per article URL for 15 minutes.

**Sanitiser rules**: allow-list of article tags only (`p, h2–h4, ul, ol, li, blockquote, a, strong, em, figure, figcaption, img, table, br, hr`); all `script, style, iframe, object, embed, form, input, button, noscript` removed; every `on*` and `style` attribute removed; links only `http(s)` and opened in a new tab with `rel="nofollow noopener noreferrer"`; images `loading="lazy"`, `decoding="async"`, `referrerpolicy="no-referrer"` (avoids publisher hotlink checks); ad/promo/related/share blocks removed before extraction by class-name patterns and per-site remove-lists.

**Ethics and legal posture** [B]:
- Always attributed; always a link to the original; canonical points to the original; reader pages are `noindex`.
- On-demand, short-lived cache, no archive.
- No paywall bypass: metered outlets stay in headline tier.
- Publishers can opt out through a link on `/about`; an outlet can be switched off in one line.
- Outgoing requests identify as a normal browser (the Android app does the same) with no cookies or login.

## 11. Design direction

Set by the builder [B]; per **U17 this is now the first deliverable** — the full
UI is designed and approved (mockups in `design/`, desktop + mobile responsive)
**before the implementation plan is written**. Inspiration gathered from Mobbin,
Dribbble, Envato and comparable news products (references in `design/`).

**Idea: a digital broadsheet.** Editorial, typographic, content-first. It
should feel like reading a front page, not using an app.

- **Type**: headlines in Noto Serif Bengali (700/900); UI and body in Noto Sans Bengali. Latin text uses the same families' Latin glyphs. Body line-height ≥ 1.7 for Bangla; no letter-spacing on Bangla; body size 17–18 px.
- **Colour**: new palette, not the app's teal. Ink-on-paper neutrals (warm off-white `#FAF7F2`, near-black `#1A1715`) with one accent, a newspaper red (`#B3261E`; dark mode `#F26B5B`). Dark mode follows the system with a manual override.
- **Layout**: 12-column grid, max-width 1200 px; hairline rules instead of cards; **thumbnails on every list item** (72–88 px, right side; feed image or paper-logo tile, U20); mobile is a single column with a top bar (no bottom tab bar).
- **Bangla details**: Bengali numerals in the Bangla UI (`৩:০০`), dates in both calendars, `lang="bn"` on Bangla text so shaping and fonts are right.
- **Motion**: minimal; `prefers-reduced-motion` respected. The only looping motion is the auto-advance inside the story overlay (U30), which never runs under reduced-motion and stops when the overlay closes.
- **Icons**: a small hand-made set; no emoji in the UI.

**UI language** [B]: Bangla by default (the audience), English available via a switch. Bangla ships in Phase 1; the English strings in Phase 2.

**Performance budgets**: LCP ≤ 2.5 s on a mid-range phone on 4G; ≤ 150 KB gzipped JavaScript on first load; CLS < 0.05; Lighthouse ≥ 90 on Performance, Accessibility, Best Practices, SEO; installable PWA. Pages are static, so these are achievable.

## 12. Logos, icons, share images

- **Logos** [B]: a build-time script (`scripts/build-logos.mjs`, `sharp`) harvests each outlet's favicon / apple-touch-icon / `og:image`, squares and pads it, and writes `public/logos/<id>.png` at 96/192/512 px. Failures get a generated monogram (first letter of the Bangla name, colour derived from the id). Results are committed, so the build is deterministic. A footer and `/about` carry the trademark disclaimer.
- **App icons and OG image**: generated with `sharp`, as in the user's other project.
- **Risk**: rendering Bangla text into a generated share image must be checked; fallback is a pre-rendered static image.

## 13. PWA

- Installable (manifest + service worker); app name পত্রিকা.
- Service worker (hand-rolled, as in the user's other project): pre-cache the shell; pages use stale-while-revalidate so an offline open shows the last-seen homepage and outlet pages; visited reader pages are cached (up to 50).
- Install hint on Chrome/Android; on iOS a short "Add to Home Screen" sheet.
- **No push notifications** (U4).

## 14. Engineering rules

- Static generation by default. Client components only for the shelf search and filters, the site-wide search and the install hint. Functions only for `/read`, `/api/refresh`, `/api/health`.
- Security: secrets are `CRON_SECRET` and the deploy-hook URL; `/read` restricted by the host allowlist; `Referrer-Policy`; HSTS.
- **Content-Security-Policy is set per route** [B], because Next.js static pages contain inline bootstrap scripts and would break under a strict policy:
  - Static pages (`/`, `/papers`, `/about`, …) allow `script-src 'self' 'unsafe-inline'` and `style-src 'self' 'unsafe-inline'`. They render only our own markup — headlines and summaries are text nodes, never raw HTML — so inline scripts are not a meaningful opening there. `img-src * data: blob:` for publisher thumbnails, `frame-ancestors 'self'`, `object-src 'none'`, `base-uri 'self'`.
  - `/read`, the one page that renders third-party HTML, gets a strict nonce-based policy (`script-src 'nonce-…' 'strict-dynamic'`, no inline), `frame-src 'none'`, `form-action 'none'`. It is a function, so it can issue a nonce per request.
  - The theme pre-paint script is a small external file, not an inline script.
- Privacy: no cookies, no analytics, no trackers in v1. The only data kept in the browser is the **favourites list in `localStorage`** (U22) — never sent anywhere; clearing site data resets it. The UI language lives in the route, not in storage.
- SEO: JSON-LD (`WebSite`, `ItemList` of outlets, `BreadcrumbList`), `sitemap.xml`, `robots.txt`, per-page titles and descriptions; reader pages `noindex` with canonical to the original.
- Accessibility: landmarks, keyboard navigation, visible focus, AA contrast, correct `lang` on every Bangla run.
- Tests (mandatory for logic): feed parsing from fixtures, sitemap and aggregator parsing, title cleaning, scoring, dedupe, extraction, **sanitiser** (must strip scripts/iframes/`on*`), host allowlist, snapshot generation with a failing feed. End-to-end smoke with Playwright. Fixtures are short excerpts with altered titles, or synthetic.
- Repo conventions: Conventional Commits; `AGENTS.md`/`CLAUDE.md` with commands; README in English with a short Bangla section.
- Documentation for backflow to the Android app: this spec's source matrix and tier findings are kept in `docs/` so the app can adopt them.

## 15. Phases

| Phase | Scope | Sessions |
|---|---|---|
| **D — UI design (U17)** | Full-site mockups in `design/` — homepage, categorised shelf, outlet page, reader — desktop and mobile responsive, light/dark; inspiration research recorded; reviewed by the user 2026-11-28 (round 1: theme and direction approved; v2 added thumbnails, carousel, favourites, category filter, manual refresh — U20–U24; round 2: app logo in the masthead, three-state theme switch, story rail replacing the carousel, reader prev/next + related — U26–U30); **final design sign-off before the plan is written** | 1–2 |
| **0 — Foundation** | Repo, CI, `data/sources.ts` converted from the probe file, snapshot script with tests, static pages with placeholder layout, hourly schedule + deploy hook, `/api/health`, first Vercel deploy, **re-probe every tier from the deployment and fix the tiers**, measure build time and quotas, logo script | 4–6 |
| **1 — Core experience** | Collect fixtures (two articles per reader-tier outlet) and find per-site selectors, homepage, shelf, outlet page, reader with sanitiser and overrides, theme and typography, Bangla UI, SEO, `/about` | 6–8 |
| **2 — PWA and polish** | Service worker, offline, install hints, accessibility and Lighthouse passes, search, English UI (`/en`), per-outlet polish | 3–5 |
| **3 — Maybe later** | Companion browser extension (true Brave-style blocking on original sites), favourites, story clustering, custom domain, privacy-friendly analytics | — |

Phase 0 exit criteria: the site rebuilds by itself every hour for two days; every
outlet's tier is confirmed from Vercel; a failed feed never breaks a build.

## 16. Decisions the builder made (check these)

Each was a sensible default the user had not explicitly approved. Since the
approval on 2026-11-28: #2 is confirmed by U18, #6 by U14, #11 by U16; #10 is
superseded by U17 (mockups now come **before the plan**); #14 is amended by U13.

1. Next.js on Vercel; GitHub Pages dropped because server-side fetching is mandatory.
2. No database at all.
3. Ad-free reading through a server-side reader, not through ad-blocking.
4. The hourly pull produces static data and redeploys the site (24 builds a day) instead of caching feeds at runtime.
5. Sources limited to about 49 BD + about 35 international outlets; the concrete list in §8.
6. Reader shows the full article text with attribution, canonical and `noindex`.
7. Outlets that block servers are kept as headlines or shelf entries rather than dropped.
8. Bing News as the aggregator fallback; Google News links stay external.
9. Bangla UI first; English strings in Phase 2.
10. New visual identity (broadsheet direction, red accent); per U17 the mockups come **before the plan**, not only before the UI.
11. MIT licence; npm; Conventional Commits; tests mandatory.
12. No analytics, no cookies, no ads.
13. No Vercel image optimisation for publisher images.
14. `potrika-web.vercel.app` as the initial domain — the user's preferred `potrika.vercel.app` is already taken (verified 2026-11-28; it serves someone else's site), and Vercel subdomains are globally unique; a custom domain is a post-v1 item (U13, U18).
15. The spec lives at `potrika-web/docs/superpowers/specs/` until the repo exists (not committed).
16. The UI language is part of the route (`/` Bangla, `/en` English) instead of a client-side switch.
17. Content-Security-Policy is strict only on `/read`; other static pages allow inline scripts because Next.js needs them.
18. At most 20 headlines and 200 summary characters per item in the snapshot.
19. The old Laravel backend (`potrika-backend`) is not used.
20. Category chips run on a build-time keyword + feed-section lexicon — deterministic, no classifier (U21) [B].
21. The thumbnail fallback is the paper's committed logo tile, so every item always has a visual (U20) [B].
22. The lead block is client-side only over the static snapshot — the story rail (U30, superseding the U23 carousel) and the story overlay never cause extra function runs [B].
23. Favourites are `localStorage`-only; server-side personalization and accounts stay post-v1 (U22) [B].
24. The theme choice (light/dark/system, U26) is one `localStorage` key applied as `data-theme`; "system" removes the attribute so the `prefers-color-scheme` rules take over.
25. The brand mark ships as a pre-cropped transparent PNG pair (navy + cream) generated from the app's `assets/logo.png`; no runtime processing (U27).
26. Reader prev/next walks the snapshot order of the section the article came from; related items share the article's topic tag, falling back to the same outlet (U28, U29) [B].

## 17. Decisions that were open — answered by the user on 2026-11-28

| # | Question | Answer |
|---|---|---|
| P1 | Full article text, or excerpt + link? | **Full text** (attribution and link intact) — U14 |
| P2 | Is the source list right? | Approved; prefer outlets that **actually work**, and the shelf must be **grouped/categorised** — U15 |
| P3 | MIT licence? | **Yes** — U16 |
| P4 | Mockups before the plan? | **Yes** — full-site UI design first, mobile responsive mandatory, inspiration from Mobbin/Dribbble/Envato — U17 |

Nothing is left open. The only detail that changed from this document's
earlier text is the deploy subdomain: `potrika.vercel.app` is taken, so v1 uses
`potrika-web.vercel.app` (U13).

## 18. Evidence

### 18.1 Probes run on 2026-11-28
- 173 candidate sites: homepage feed discovery, feed fetch and parse, article-page extraction test (plain HTTP client with a browser user agent; Googlebot user agent as a second attempt), news-sitemap discovery.
- Aggregator coverage: Bing News RSS vs Google News RSS for 27 BD domains.
- Headless Chrome (temporary profile) for 10 Cloudflare-protected homepages.
- Origin: Dhaka, Bangladesh. Everything must be re-checked from Vercel.
- Per-outlet results for the curated list: `data/2026-11-28-potrika-web-source-probe.json` (90 outlets; 13 reader-from-feed, 34 reader-by-extraction, 43 headlines/external before the Vercel re-probe).

### 18.2 Hosting and platform facts (checked 2026-11-28)
- Hobby plan table and limits: https://vercel.com/docs/plans/hobby (updated 2026-11-12) — 1 M CDN requests, 100 GB transfer, 1 M function invocations, 4 CPU-hours, 5,000 image transformations, 100 deployments/day.
- CDN usage: https://vercel.com/docs/manage-cdn-usage (updated 2026-09-14) — "Static assets and functions all incur CDN Requests."
- Image optimization limits: https://vercel.com/docs/image-optimization/limits-and-pricing (updated 2026-11-12) — over quota returns 402.
- Runtime Cache: https://vercel.com/docs/runtime-cache (updated 2026-08-28) — Hobby 1 M reads / 200 K writes per month, 2 MB item limit, shared per team on Hobby; new teams use it for `fetch` caching from 2026-10-30.
- Turso free plan (only relevant if a database is added later): 5 GB, no credit card, libSQL open source.

### 18.3 Ad-blocking facts (checked 2026-11-28)
- Brave engine and layer: https://github.com/brave/adblock-rust (MPL-2.0), https://brave.com/blog/improved-ad-blocker-performance
- Brave lists: https://github.com/brave/adblock-lists, https://github.com/brave/adblock-resources/blob/master/filter_lists/list_catalog.json
- Same-origin policy and service-worker scope: https://developer.mozilla.org/en-US/docs/Web/Security/Same-origin_policy, https://developer.mozilla.org/en-US/docs/Web/API/ServiceWorkerContainer/register
- `iframe` attributes and `csp` support: https://html.spec.whatwg.org/multipage/iframe-embed-object.html#the-iframe-element, https://caniuse.com/mdn-html_elements_iframe_csp (Chrome 61+, Edge 79+ only, 78.7 % global)
- Manifest V3 route: https://developer.chrome.com/docs/extensions/reference/api/declarativeNetRequest, https://github.com/gorhill/uBlock/tree/master/platform/mv3
- Reader libraries: `@mozilla/readability` 0.6.0 (does not sanitise; removes iframes/embeds; has a lazy-image fix), https://github.com/mozilla/readability
- Filter-list licences: EasyList GPLv3+/CC BY-SA 3.0+ (https://easylist.to/pages/licence.html); uBlock filters GPL-3.0; no Bangla-specific list found.

### 18.4 Popularity
- Semrush, Newspapers in Bangladesh (Oct 2026): https://www.semrush.com/trending-websites/bd/newspapers
- Similarweb News & Media, worldwide (Oct 2026): https://www.similarweb.com/top-websites/news-and-media/ (no Bangladesh list exists)
- Wikipedia, List of newspapers in Bangladesh: https://en.wikipedia.org/wiki/List_of_newspapers_in_Bangladesh

### 18.5 Existing work the design builds on
- Android app `tamzidpeace/potrika`: 412-source registry, feed parsing rules, round-robin feed balance, verified BD feed table (`docs/superpowers/specs/2026-07-06-bd-feeds-verified.md`).
- Web project `tamzidpeace/hawa-aqi`: Next.js App Router + PWA conventions followed here.

## 19. Risks

| Risk | Likelihood | Mitigation |
|---|---|---|
| Vercel's build or function region is blocked by more outlets than Dhaka was | Medium | Tier re-probe from the deployment in Phase 0; every page degrades gracefully; the shelf always works |
| Hook-triggered builds get skipped by Vercel's "ignored build step", or are too slow | Low–Medium | Configure the ignored-build step explicitly; fallback in §7.1 (runtime cache) keeps everything else unchanged |
| Hourly schedule product changes or misses runs | Low | Staleness is visible on the site and at `/api/health`; a GitHub Actions hourly ping can call the same hook |
| Feed rot over time | High, slowly | Weekly scheduled probe in CI reporting broken feeds; one file to fix |
| Free-tier traffic ceiling (~1 M CDN requests a month) | Medium if the site becomes popular | Static pages and the service worker keep requests per visit low; publisher images are not proxied |
| Publisher objects to the reader | Low | Opt-out on `/about`; one-line switch per outlet; attribution, canonical, `noindex` |
| Publisher CDNs block hotlinked images | Medium | `no-referrer`, monogram fallback, text-first layout |
| Bangla rendering in generated share images | Medium | Verify early; static fallback |
| Vercel alias `potrika` already taken | **Confirmed** (2026-11-28 — it serves someone else's site) | `potrika-web.vercel.app` for v1; custom domain post-v1 (U13, U18) |
