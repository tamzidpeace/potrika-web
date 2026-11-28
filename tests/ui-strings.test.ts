import { describe, expect, it } from "vitest";
import { UI, type StringKey } from "../src/lib/ui-strings";

const REQUIRED: StringKey[] = [
  "siteName", "tagline", "banglaEdition", "adFree", "fetchedAt", "refreshTitle",
  "refreshDone", "stale", "navLead", "navFav", "navLatest", "navWorld",
  "navEnglish", "navPapers", "kickerLead", "kickerFav", "kickerLatest",
  "kickerWorld", "kickerEnglish", "kickerPapers", "kickerRelated",
  "storyHint", "storyRead", "closeStory", "badgeRead", "badgeHeadline",
  "badgeExternal", "dupLabel", "favPanelTitle", "favPanelNote", "addAllPapers",
  "starAdd", "starRemove", "chipAll", "topicNational", "topicEconomy",
  "topicSports", "topicWorld", "topicTech", "topicGeneral", "showingCount",
  "readFull", "original", "prevLabel", "nextLabel", "related", "readerNote",
  "searchPlaceholder", "searchHint", "officialSite", "allPapers", "shelfOnly",
  "footerDisclaimer", "howItWorks", "github", "aboutTitle", "themeGroupLabel",
  "themeModeLight", "themeModeDark", "themeModeSystem",
];

describe("ui-strings", () => {
  it("has every required Bangla string, non-empty, without TODOs", () => {
    for (const key of REQUIRED) {
      const v = UI.bn[key];
      expect(v, key).toBeDefined();
      expect(v.length, key).toBeGreaterThan(0);
      expect(v, key).not.toMatch(/TODO/i);
    }
  });

  it("exposes the same key set for every language", () => {
    const bnKeys = Object.keys(UI.bn).sort();
    const enKeys = Object.keys(UI.en).sort();
    expect(enKeys).toEqual(bnKeys);
  });
});
