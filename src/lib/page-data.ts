// Build-time snapshot loader (spec §7.1): pages read the static JSON from
// disk during `next build`; browsers never download snapshot.json.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Meta, Snapshot } from "./types";

export const SNAPSHOT_PATH = join(process.cwd(), "public", "data", "snapshot.json");

/** meta.json loader for /api/health. */
export function loadMeta(): Meta | null {
  try {
    return JSON.parse(
      readFileSync(join(process.cwd(), "public", "data", "meta.json"), "utf8"),
    ) as Meta;
  } catch {
    return null;
  }
}

export function loadSnapshot(path: string = SNAPSHOT_PATH): Snapshot | null {
  try {
    return JSON.parse(readFileSync(path, "utf8")) as Snapshot;
  } catch {
    return null;
  }
}

/** Full-source article loader for /read: full/<srcId>.json → itemId → html. */
export function loadFullArticles(
  srcId: string,
): (itemId: string) => string | undefined {
  let articles: Record<string, string> | null = null;
  try {
    const raw = readFileSync(
      join(process.cwd(), "public", "data", "full", `${srcId}.json`),
      "utf8",
    );
    articles = (JSON.parse(raw) as { articles: Record<string, string> })
      .articles;
  } catch {
    articles = null;
  }
  return (itemId) => articles?.[itemId];
}
