// GET /api/health — build freshness summary from meta.json: when the snapshot
// was generated, which feeds failed and why, and whether the build is within
// the 3-hour freshness budget (spec §7.1). Always 200 — monitoring should be
// able to see *why* the build is stale, not just that it is.
import { loadMeta } from "@/lib/page-data";

export const dynamic = "force-dynamic";

const FRESH_MS = 3 * 60 * 60 * 1000;

export function GET(): Response {
  const meta = loadMeta();
  const generatedAt = meta?.generatedAt ?? null;
  const failed = Object.entries(meta?.feeds ?? {})
    .filter(([, feed]) => !feed.ok)
    .map(([id, feed]) => ({ id, error: feed.error ?? "unknown" }));
  const ok = Boolean(
    generatedAt && Date.now() - new Date(generatedAt).getTime() < FRESH_MS,
  );
  return Response.json({ generatedAt, failed, ok });
}
