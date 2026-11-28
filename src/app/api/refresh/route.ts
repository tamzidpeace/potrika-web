// GET /api/refresh — the hourly cron entry point (Vercel schedule + GitHub
// Actions fallback). Requires x-cron-secret === CRON_SECRET; POSTs the
// Vercel deploy hook so the next build re-runs scripts/build-snapshot.ts.
// Never echoes secret values; hook failures degrade to 502.
export const dynamic = "force-dynamic";

export async function GET(request: Request): Promise<Response> {
  const secret = request.headers.get("x-cron-secret");
  if (!secret || secret !== process.env.CRON_SECRET) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  const hook = process.env.VERCEL_DEPLOY_HOOK_URL;
  if (!hook) {
    return Response.json({ error: "hook not configured" }, { status: 502 });
  }

  try {
    const res = await fetch(hook, {
      method: "POST",
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) {
      return Response.json({ triggered: false, status: res.status }, { status: 502 });
    }
    return Response.json({ triggered: true });
  } catch {
    return Response.json({ triggered: false }, { status: 502 });
  }
}
