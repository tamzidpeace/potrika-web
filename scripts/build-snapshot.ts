// Snapshot entry point (spec §7.1): pulls every feed and writes public/data/.
// Run via `npm run snapshot`. A failing feed never fails the build.
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { buildSnapshot, writeSnapshot } from "../src/lib/snapshot";
import { SOURCES } from "../data/sources";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dir = join(root, "public", "data");

const artifacts = await buildSnapshot(SOURCES);
writeSnapshot(dir, artifacts);

const failed = Object.entries(artifacts.meta.feeds).filter(([, f]) => !f.ok);
console.log(
  `snapshot written to ${dir}: ${Object.keys(artifacts.snapshot.items).length} items, ` +
    `${failed.length} failed feed(s) -> ${failed.map(([id]) => id).join(", ") || "none"}`,
);
