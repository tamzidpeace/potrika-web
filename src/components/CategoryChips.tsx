"use client";

// সর্বশেষ + category chips (U21): সব / জাতীয় / অর্থনীতি / খেলা / বিশ্ব /
// প্রযুক্তি — client-side filter over the statically rendered list.
import { useState } from "react";
import { ItemRow } from "./ItemRow";
import { toBnDigits } from "@/lib/format";
import { UI } from "@/lib/ui-strings";
import type { SnapshotItem, Source, Topic } from "@/lib/types";

const CHIPS: { topic: Topic | "all"; label: string }[] = [
  { topic: "all", label: UI.bn.chipAll },
  { topic: "national", label: UI.bn.topicNational },
  { topic: "economy", label: UI.bn.topicEconomy },
  { topic: "sports", label: UI.bn.topicSports },
  { topic: "world", label: UI.bn.topicWorld },
  { topic: "tech", label: UI.bn.topicTech },
];

export function CategoryChips({
  latestIds,
  itemsById,
  srcById,
  now,
}: {
  latestIds: string[];
  itemsById: Record<string, SnapshotItem>;
  srcById: Record<string, Source>;
  now: Date;
}) {
  const [active, setActive] = useState<Topic | "all">("all");
  const ids = active === "all" ? latestIds : latestIds.filter((id) => itemsById[id]?.topic === active);

  return (
    <>
      <div className="chiprow" style={{ margin: "0 0 6px" }}>
        {CHIPS.map(({ topic, label }) => (
          <button
            key={topic}
            type="button"
            className={`chip${active === topic ? " active" : ""}`}
            onClick={() => setActive(topic)}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="latest-cols" id="latestList">
        {ids.map((id) => {
          const it = itemsById[id];
          if (!it) return null;
          const s = srcById[it.src];
          if (!s) return null;
          return <ItemRow key={id} item={it} s={s} now={now} />;
        })}
      </div>
      {active !== "all" ? (
        <p style={{ fontSize: 12.5, color: "var(--ink-faint)", marginTop: 12 }}>
          {active === "world" ? UI.bn.topicWorld : CHIPS.find((c) => c.topic === active)?.label} —{" "}
          {toBnDigits(ids.length)}
          {UI.bn.showingCount}
        </p>
      ) : null}
    </>
  );
}
