// Task 20 — deterministic e2e fixture (`npm run sample-snapshot`, run once,
// output committed): a tiny hand-crafted snapshot covering the flows the
// Playwright smoke exercises — a full-tier source with stored articles, an
// English external source, a Bangla world source. Toy headlines; no network.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { itemIdFor } from "../src/lib/snapshot";
import type { SearchEntry, Snapshot, SnapshotItem, Topic } from "../src/lib/types";

const OUT = "tests/fixtures/sample-snapshot";
const NOW = "2026-11-28T10:00:00.000Z";

// links must live inside each source's allowlisted hosts (the reader route
// validates them) and item ids must equal the pipeline's itemIdFor hash so
// full/<src>.json lookups hit.
const HOST = {
  "prothom-alo": "www.prothomalo.com",
  "daily-star": "www.thedailystar.net",
  "bbc-bangla": "www.bbc.com",
  samakal: "www.samakal.com",
} as const;

const mk = (
  src: keyof typeof HOST,
  slug: string,
  title: string,
  topic: Topic,
  minutesAgo: number,
  extra: Partial<SnapshotItem> = {},
): SnapshotItem => {
  const link = `https://${HOST[src]}/story/${slug}`;
  return {
    id: itemIdFor(src, link),
    src,
    title,
    link,
    time: new Date(new Date(NOW).getTime() - minutesAgo * 60_000).toISOString(),
    summary: `${title} — নমুনা সারাংশ।`,
    image: null,
    topic,
    lang: src === "daily-star" ? "en" : "bn",
    position: extra.position ?? 1,
    ...extra,
  };
};

const pa = [
  mk("prothom-alo", "pa1", "নমুনা শিরোনাম: প্রথম পাতার প্রধান খবর", "national", 20, { position: 1 }),
  mk("prothom-alo", "pa2", "নমুনা শিরোনাম: দ্বিতীয় প্রধান খবর", "national", 55, { position: 2 }),
  mk("prothom-alo", "pa3", "নমুনা শিরোনাম: তৃতীয় প্রধান খবর", "economy", 95, { position: 3 }),
  mk("prothom-alo", "pa4", "নমুনা শিরোনাম: চতুর্থ প্রধান খবর", "national", 140, { position: 4 }),
  mk("prothom-alo", "pa5", "নমুনা শিরোনাম: পঞ্চম প্রধান খবর", "tech", 200, { position: 5 }),
  mk("prothom-alo", "pa6", "নমুনা শিরোনাম: ষষ্ঠ প্রধান খবর", "national", 260, { position: 6 }),
];
const ds = [
  mk("daily-star", "ds1", "Sample headline: first English story", "national", 35, { position: 1 }),
  mk("daily-star", "ds2", "Sample headline: second English story", "economy", 120, { position: 2 }),
  mk("daily-star", "ds3", "Sample headline: third English story", "world", 300, { position: 3 }),
];
const bbc = [
  mk("bbc-bangla", "bb1", "নমুনা শিরোনাম: আন্তর্জাতিক খবর এক", "world", 45, { position: 1 }),
  mk("bbc-bangla", "bb2", "নমুনা শিরোনাম: আন্তর্জাতিক খবর দুই", "world", 400, { position: 2 }),
];
const sk = [
  mk("samakal", "sk1", "নমুনা শিরোনাম: সমকালের খবর এক", "national", 70, { position: 1 }),
  mk("samakal", "sk2", "নমুনা শিরোনাম: সমকালের খবর দুই", "sports", 180, { position: 2 }),
  mk("samakal", "sk3", "নমুনা শিরোনাম: সমকালের খবর তিন", "national", 500, { position: 3 }),
];

const items = [...pa, ...ds, ...bbc, ...sk];
const byId = Object.fromEntries(items.map((it) => [it.id, it]));

const ids = (list: SnapshotItem[]) => list.map((it) => it.id);
const bucket = (topic: Topic) => ids(items.filter((it) => it.topic === topic));

const snapshot: Snapshot = {
  generatedAt: NOW,
  items: byId,
  rail: ids(pa.slice(0, 3)),
  latest: ids(items.slice(0, 8)),
  world: ids(bbc),
  english: ids(ds),
  favourites: [...ids(pa.slice(0, 3)), ...ids(bbc), ...ids(sk.slice(0, 2)), ...ids(ds.slice(0, 1))],
  byCategory: {
    national: bucket("national"),
    economy: bucket("economy"),
    sports: bucket("sports"),
    world: bucket("world"),
    tech: bucket("tech"),
    general: [],
  },
  dupes: {},
};

// full-tier article bodies for the reader flow (≥250 chars, real markup)
const articleBody = (title: string, lead: string): string =>
  [
    `<h2>${title}</h2>`,
    `<p>${lead}</p>`,
    "<p>এটি নমুনা প্রতিবেদনের দ্বিতীয় অনুচ্ছেদ — ই-২২ স্মোক পরীক্ষা নিশ্চিত করে যে স্যানিটাইজড বডি ঠিকভাবে রেন্ডার হচ্ছে এবং অনুচ্ছেদের ফন্ট, লাইন-হাইট ও রঙ ডিজাইন অনুযায়ী আসছে।</p>",
    "<p>তৃতীয় অনুচ্ছেদে বাড়তি লেখা রাখা হয়েছে যাতে পাঠ্যের দৈর্ঘ্য ২৫০ অক্ষর ছাড়িয়ে যায় এবং রিডার পাতার স্ক্রল-প্রোগ্রেস বারও চলে। প্রতিবেদনের স্বত্ব মূল পত্রিকার; এই নমুনাটি শুধু পরীক্ষার জন্য।</p>",
  ].join("");

const fullProthomAlo = {
  generatedAt: NOW,
  articles: {
    [pa[0].id]: articleBody(
      "প্রথম পাতার প্রধান খবর",
      "নমুনা প্রতিবেদনের প্রথম অনুচ্ছেদ — এই লেখাটি ই-২২ স্মোক পরীক্ষার জন্য তৈরি; ঢাকার আকাশ, রাজধানীর রাস্তা আর সংবাদের জগতের কোনো খবরের সাথে এর মিল সাংকেতিক ছাড়া নয়।",
    ),
    [pa[1].id]: articleBody(
      "দ্বিতীয় প্রধান খবর",
      "দ্বিতীয় নমুনা প্রতিবেদন — পাঠক যাতে স্ক্রল করে পর/আগের খবরের তীরচিহ্ন দেখতে পারেন সে জন্য যথেষ্ট দৈর্ঘ্যের লেখা; প্রতিটি অনুচ্ছেদ ডিজাইনের প্রতিবেদন-স্টাইল অনুসরণ করে।",
    ),
  },
};

const searchIndex: SearchEntry[] = items.map((it) => ({
  t: it.title,
  s: it.src,
  u: it.link,
}));

const meta = {
  generatedAt: NOW,
  feeds: {
    "prothom-alo": { ok: true, items: 6, ms: 120 },
    "daily-star": { ok: true, items: 3, ms: 90 },
    "bbc-bangla": { ok: true, items: 2, ms: 110 },
    samakal: { ok: true, items: 3, ms: 130 },
  },
};

mkdirSync(join(OUT, "full"), { recursive: true });
writeFileSync(join(OUT, "snapshot.json"), JSON.stringify(snapshot));
writeFileSync(join(OUT, "full", "prothom-alo.json"), JSON.stringify(fullProthomAlo));
writeFileSync(join(OUT, "search-index.json"), JSON.stringify(searchIndex));
writeFileSync(join(OUT, "meta.json"), JSON.stringify(meta));
console.log(`wrote ${OUT} (${items.length} items)`);
