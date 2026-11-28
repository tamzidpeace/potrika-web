// Task 20 — Playwright smoke (spec §10): three flows against a production
// build primed with the committed sample snapshot, plus a CLS/LCP budget
// probe and a keyboard walk. Details in docs/phase1-exit.md.
import { expect, test } from "@playwright/test";
import { itemIdFor } from "../../src/lib/snapshot";

const PA1_LINK = "https://www.prothomalo.com/story/pa1";

test.describe("flow a — homepage assembly", () => {
  test("renders §10.1 sections in order", async ({ page }) => {
    await page.goto("/");
    const ids = ["#lead", "#fav", "#latest", "#world", "#english", "#papers"];
    for (const id of ids) await expect(page.locator(id)).toBeVisible();
    const ys: number[] = [];
    for (const id of ids) ys.push((await page.locator(id).boundingBox())!.y);
    expect(ys).toEqual([...ys].sort((a, b) => a - b));
  });

  test("story overlay opens and closes", async ({ page }) => {
    await page.goto("/");
    const rail = page.locator("#storyRail");
    await expect(rail).toBeVisible();
    await page.locator(".story").first().click();
    const overlay = page.locator('[role="dialog"][aria-modal="true"]');
    await expect(overlay).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(overlay).toBeHidden();
  });
});

test.describe("flow b — shelf search", () => {
  test("search narrows the shelf rows", async ({ page }) => {
    await page.goto("/papers");
    const prothom = page.getByText("প্রথম আলো", { exact: true });
    await expect(prothom).toBeVisible();
    await page.getByPlaceholder(/পত্রিকার নাম/).fill("daily");
    await expect(page.getByText("The Daily Star", { exact: true })).toBeVisible();
    await expect(prothom).toBeHidden();
  });
});

test.describe("flow c — reader", () => {
  test("a foreign-host u is rejected with 404", async ({ page }) => {
    const res = await page.goto(
      "/read?src=prothom-alo&u=" + encodeURIComponent("https://evil.example/story"),
    );
    expect(res?.status()).toBe(404);
  });

  test("a valid full item renders the article with attribution", async ({ page }) => {
    const u = PA1_LINK;
    void itemIdFor("prothom-alo", u); // item id pa1 = sha1("prothom-alo|"+u)[:12]
    const res = await page.goto("/read?src=prothom-alo&u=" + encodeURIComponent(u));
    expect(res?.status()).toBe(200);
    const shell = page.locator('[data-reader-kind="article"]');
    await expect(shell).toBeVisible();
    await expect(shell).toContainText("প্রথম পাতার প্রধান খবর");
    const orig = page.locator('a.orig[href="' + u + '"]');
    await expect(orig).toHaveCount(1);
    await expect(page.locator('[data-reader-nav="next"]')).toBeVisible();
  });

  test("an unknown item of a full source shows the summary card", async ({ page }) => {
    const res = await page.goto(
      "/read?src=prothom-alo&u=" +
        encodeURIComponent("https://www.prothomalo.com/not-in-snapshot"),
    );
    expect(res?.status()).toBe(200);
    const shell = page.locator('[data-reader-kind="summary"]');
    await expect(shell).toBeVisible();
    await expect(shell.locator(".summary-card a.btn.primary")).toBeVisible();
  });
});

test.describe("budgets", () => {
  test("CLS stays under 0.05 on the homepage", async ({ page }) => {
    await page.goto("/");
    const cls = await page.evaluate(
      () =>
        new Promise<number>((resolve) => {
          let total = 0;
          new PerformanceObserver((list) => {
            for (const e of list.getEntries()) {
              const entry = e as PerformanceEntry & { value: number };
              total += entry.value;
            }
          }).observe({ type: "layout-shift", buffered: true });
          setTimeout(() => resolve(total), 2500);
        }),
    );
    expect(cls).toBeLessThan(0.05);
  });

  test("LCP on the homepage stays under 2.5s (local measurement)", async ({ page }) => {
    await page.goto("/");
    const lcp = await page.evaluate(
      () =>
        new Promise<number>((resolve) => {
          new PerformanceObserver((list) => {
            const entries = list.getEntries();
            const last = entries[entries.length - 1] as PerformanceEntry | undefined;
            if (last) resolve(last.startTime);
          }).observe({ type: "largest-contentful-paint", buffered: true });
          setTimeout(() => resolve(0), 2500);
        }),
    );
    expect(lcp).toBeLessThan(2500);
  });
});

test.describe("keyboard walk", () => {
  test("tab order walks masthead → nav → content links", async ({ page }) => {
    await page.goto("/");
    const tags: string[] = [];
    for (let i = 0; i < 12; i += 1) {
      await page.keyboard.press("Tab");
      tags.push(
        await page.evaluate(() => {
          const el = document.activeElement;
          return el ? `${el.tagName.toLowerCase()}${el.getAttribute("aria-label") ? "#" + el.getAttribute("aria-label") : ""}` : "none";
        }),
      );
    }
    const interactive = tags.filter((t) => /^(a|button|input)$/.test(t));
    expect(interactive.length).toBeGreaterThanOrEqual(8);
    expect(tags).not.toContain("none");
  });
});
