// Task 16 — /api/refresh (cron-gated deploy-hook trigger) and /api/health
// (meta.json summary). Node env; handlers called directly with a fetch stub.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET as refreshGET } from "../src/app/api/refresh/route";
import { GET as healthGET } from "../src/app/api/health/route";

const SECRET = "test-secret-123";
const HOOK = "https://api.vercel.com/v1/integrations/deploy/QabcXYZhook";

// mutable fixture the hoisted mock reads — set per test
const state = vi.hoisted(() => ({
  meta: null as {
    generatedAt: string;
    feeds: Record<string, { ok: boolean; items: number; ms: number; error?: string }>;
  } | null,
}));

vi.mock("../src/lib/page-data", () => ({
  loadMeta: () => state.meta,
}));

const refresh = () => refreshGET(new Request("http://localhost:3000/api/refresh"));
const health = () => healthGET();

beforeEach(() => {
  vi.stubEnv("CRON_SECRET", SECRET);
  vi.stubEnv("VERCEL_DEPLOY_HOOK_URL", HOOK);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  state.meta = null;
});

describe("GET /api/refresh", () => {
  it("401s on a missing or wrong secret and never touches the hook", async () => {
    const spy = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(""));
    const noHeader = await refreshGET(
      new Request("http://localhost:3000/api/refresh"),
    );
    expect(noHeader.status).toBe(401);

    const wrong = await refreshGET(
      new Request("http://localhost:3000/api/refresh", {
        headers: { "x-cron-secret": "nope" },
      }),
    );
    expect(wrong.status).toBe(401);
    expect(spy).not.toHaveBeenCalled();
  });

  it("POSTs the deploy hook once and returns {triggered:true} without leaking secrets", async () => {
    const spy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response("ok", { status: 200 }));
    const res = await refreshGET(
      new Request("http://localhost:3000/api/refresh", {
        headers: { "x-cron-secret": SECRET },
      }),
    );
    expect(res.status).toBe(200);
    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy.mock.calls[0]?.[0]).toBe(HOOK);
    expect((spy.mock.calls[0]?.[1] as RequestInit)?.method).toBe("POST");

    const body = await res.text();
    expect(JSON.parse(body)).toEqual({ triggered: true });
    expect(body).not.toContain(SECRET);
    expect(body).not.toContain("QabcXYZhook");
  });

  it("502s when the hook fails, without leaking secrets", async () => {
    const spy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response("boom", { status: 500 }));
    const res = await refreshGET(
      new Request("http://localhost:3000/api/refresh", {
        headers: { "x-cron-secret": SECRET },
      }),
    );
    expect(res.status).toBe(502);
    const body = await res.text();
    expect(body).not.toContain(SECRET);
    expect(body).not.toContain("QabcXYZhook");
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it("502s when the hook cannot be reached", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("network"));
    const res = await refreshGET(
      new Request("http://localhost:3000/api/refresh", {
        headers: { "x-cron-secret": SECRET },
      }),
    );
    expect(res.status).toBe(502);
  });
});

describe("GET /api/health", () => {
  it("summarises meta.json and reports ok:false when the snapshot is 4h old", async () => {
    state.meta = {
      generatedAt: new Date(Date.now() - 4 * 3600_000).toISOString(),
      feeds: {
        "prothom-alo": { ok: true, items: 20, ms: 300 },
        "the-guardian": { ok: false, items: 0, ms: 100, error: "403" },
        reuters: { ok: false, items: 0, ms: 110, error: "timeout" },
      },
    };
    const res = health();
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      generatedAt: string;
      failed: { id: string; error: string }[];
      ok: boolean;
    };
    expect(body.generatedAt).toBe(state.meta.generatedAt);
    expect(body.ok).toBe(false);
    expect(body.failed).toEqual([
      { id: "the-guardian", error: "403" },
      { id: "reuters", error: "timeout" },
    ]);
  });

  it("reports ok:true for a fresh snapshot", async () => {
    state.meta = {
      generatedAt: new Date(Date.now() - 60_000).toISOString(),
      feeds: { "prothom-alo": { ok: true, items: 20, ms: 300 } },
    };
    const body = (await health().json()) as { ok: boolean; failed: unknown[] };
    expect(body.ok).toBe(true);
    expect(body.failed).toEqual([]);
  });

  it("200s even when meta.json is missing", async () => {
    const res = health();
    expect(res.status).toBe(200);
    const body = (await res.json()) as { generatedAt: unknown; ok: boolean };
    expect(body.generatedAt).toBeNull();
    expect(body.ok).toBe(false);
  });
});
