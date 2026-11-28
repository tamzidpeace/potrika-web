// Playwright globalTeardown: put the live snapshot back after the smoke run
// (prepare-e2e.ts moved it to .e2e-data-backup before installing the sample).
import { existsSync, renameSync, rmSync } from "node:fs";

export default function (): void {
  if (!existsSync(".e2e-data-backup")) return;
  rmSync("public/data", { recursive: true, force: true });
  renameSync(".e2e-data-backup", "public/data");
  console.log("public/data restored from .e2e-data-backup");
}
