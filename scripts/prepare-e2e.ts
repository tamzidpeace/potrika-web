// Task 20 — e2e prep (`npm run e2e:start` step 1): install the committed
// sample snapshot into public/data so `next build` prerenders deterministic
// pages. The live snapshot (git-ignored) is backed up to .e2e-data-backup and
// playwright's globalTeardown (scripts/e2e-restore.ts) puts it back — a bare
// `npm run dev` must never wake up with toy headlines.
import { cpSync, existsSync, renameSync, rmSync } from "node:fs";

const DATA = "public/data";
const BACKUP = ".e2e-data-backup";

// a crashed earlier run may have left the backup behind — restore it first
if (existsSync(BACKUP)) {
  rmSync(DATA, { recursive: true, force: true });
  renameSync(BACKUP, DATA);
  console.log("previous run's backup restored first");
}

if (existsSync(DATA)) renameSync(DATA, BACKUP);
cpSync("tests/fixtures/sample-snapshot", DATA, { recursive: true });
console.log("public/data ← tests/fixtures/sample-snapshot (live data in .e2e-data-backup)");
