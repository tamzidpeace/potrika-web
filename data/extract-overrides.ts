// Per-site extraction overrides (spec §9): a few big outlets have markup the
// generic extractor mis-scores. `content` narrows extraction to one container;
// `remove` drops listed selectors before Readability runs. Filled per-site in
// Task 19 after the deployment-based re-probe — keep this file tiny and boring.
export interface Override {
  content?: string;
  remove?: string[];
}

export const OVERRIDES: Record<string, Override> = {};
