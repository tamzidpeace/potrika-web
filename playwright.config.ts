// Task 20 — Playwright smoke config: boots a production build (build pulls
// nothing live — e2e prep installs the committed sample snapshot first).
import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 30_000,
  use: {
    baseURL: "http://localhost:3311",
    viewport: { width: 1280, height: 900 },
    // system Chrome — the Playwright CDN is unreachable from some networks
    channel: "chrome",
  },
  webServer: {
    command: "npm run e2e:start",
    url: "http://localhost:3311",
    reuseExistingServer: !process.env.CI,
    timeout: 300_000,
  },
});
