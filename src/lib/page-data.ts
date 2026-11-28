// Build-time snapshot loader (spec §7.1): pages read the static JSON from
// disk during `next build`; browsers never download snapshot.json.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Snapshot } from "./types";

export const SNAPSHOT_PATH = join(process.cwd(), "public", "data", "snapshot.json");

export function loadSnapshot(path: string = SNAPSHOT_PATH): Snapshot | null {
  try {
    return JSON.parse(readFileSync(path, "utf8")) as Snapshot;
  } catch {
    return null;
  }
}
