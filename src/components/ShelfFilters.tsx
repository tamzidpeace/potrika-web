"use client";

// The categorised shelf (spec §10.2, U15): groups derived from kind+region+lang
// (computed on the server); the kind/language chips and the dual-name search
// are client-side.
import { useMemo, useState } from "react";
import Link from "next/link";
import { FavStar } from "./FavStar";
import { badgeLabel, SourceMonogram } from "./ItemRow";
import { SOURCES } from "@/lib/sources";
import { UI } from "@/lib/ui-strings";
import type { Source } from "@/lib/types";

export interface ShelfGroupData {
  title: string;
  ids: string[];
}

const KIND_CHIPS = ["দৈনিক", "অনলাইন", "টিভি", "ম্যাগাজিন", "আন্তর্জাতিক"];

const kindOf = (s: Source): string => {
  if (s.region === "intl") return "আন্তর্জাতিক";
  if (s.kind === "tv") return "টিভি";
  if (s.kind === "magazine") return "ম্যাগাজিন";
  if (s.kind === "online") return "অনলাইন";
  return "দৈনিক";
};

export function ShelfView({ groups }: { groups: ShelfGroupData[] }) {
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<string | null>(null);

  const byId = useMemo(() => new Map(SOURCES.map((s) => [s.id, s])), []);

  const q = query.trim().toLowerCase();
  const visible = (ids: string[]): Source[] =>
    ids
      .map((id) => byId.get(id))
      .filter((s): s is Source => Boolean(s))
      .filter((s) => (kind ? kindOf(s) === kind : true))
      .filter((s) =>
        q === ""
          ? true
          : s.name.toLowerCase().includes(q) ||
            (s.nameBn ?? "").toLowerCase().includes(q),
      );

  return (
    <>
      <div className="searchline">
        <input
          type="search"
          placeholder={UI.bn.searchPlaceholder}
          aria-label={UI.bn.searchPlaceholder}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <span className="hint">{UI.bn.searchHint}</span>
      </div>
      <div className="chiprow" style={{ marginBottom: 8 }}>
        <button
          type="button"
          className={`chip${kind === null ? " active" : ""}`}
          onClick={() => setKind(null)}
        >
          {UI.bn.chipAll}
        </button>
        {KIND_CHIPS.map((k) => (
          <button
            key={k}
            type="button"
            className={`chip${kind === k ? " active" : ""}`}
            onClick={() => setKind(kind === k ? null : k)}
          >
            {k}
          </button>
        ))}
      </div>
      {groups.map((g) => {
        const items = visible(g.ids);
        if (items.length === 0) return null;
        return (
          <div className="dir-group" key={g.title}>
            <div className="kicker">{g.title}</div>
            <div className="dir-grid">
              {items.map((s) => {
                const { text, read } = badgeLabel(s);
                return (
                  <div className="dir-card" key={s.id}>
                    <SourceMonogram src={s} />
                    <span className="names">
                      <span className="bn">{s.nameBn ?? s.name}</span>
                      <br />
                      <span className="en">
                        {s.name} · {kindOf(s)}
                      </span>
                    </span>
                    <span className="cue" style={{ display: "inline-flex", gap: 8, alignItems: "center" }}>
                      <span className={`badge${read ? " read" : ""}`}>{text}</span>
                      <Link className="badge" href={`/papers/${s.id}`}>
                        খবর
                      </Link>
                      <a
                        className="badge"
                        href={s.website}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {UI.bn.officialSite}
                      </a>
                      <FavStar sourceId={s.id} />
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </>
  );
}
