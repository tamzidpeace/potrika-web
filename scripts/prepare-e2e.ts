// Task 20 — e2e prep (`npm run e2e:start` step 1): install the committed
// sample snapshot into public/data so `next build` prerenders deterministic
// pages. Real data is a re-run of `npm run snapshot` away (git-ignored).
import { cpSync, rmSync } from "node:fs";

rmSync("public/data", { recursive: true, force: true });
cpSync("tests/fixtures/sample-snapshot", "public/data", { recursive: true });
console.log("public/data ← tests/fixtures/sample-snapshot");
