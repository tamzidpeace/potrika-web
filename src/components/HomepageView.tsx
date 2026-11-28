// Homepage assembly (spec §10.1, v3 order): masthead + dateline with manual
// refresh → story rail (U30) → favourites (U22) → latest with chips (U21) →
// world → English → paper strip → footer. Server-rendered; the interactive
// pieces are small client components.
import Link from "next/link";
import { CategoryChips } from "./CategoryChips";
import { FavouritesSection } from "./FavouritesSection";
import { ItemRow } from "./ItemRow";
import { ManualRefresh } from "./ManualRefresh";
import { Masthead } from "./Masthead";
import { PaperStrip } from "./PaperStrip";
import { StoryRail } from "./StoryRail";
import { banglaClockTime, dhakaDateParts } from "@/lib/format";
import { SOURCES } from "@/lib/sources";
import { UI } from "@/lib/ui-strings";
import type { SnapshotItem, Snapshot, Source } from "@/lib/types";

const RAIL_SIZE = 8;

const srcById: Record<string, Source> = Object.fromEntries(
  SOURCES.map((s) => [s.id, s]),
);

function Footer() {
  return (
    <footer className="footer rise d6">
      <div className="row">
        <span>{UI.bn.footerDisclaimer}</span>
        <span>
          <Link href="/about">{UI.bn.howItWorks}</Link> · <a href="https://github.com/tamzidpeace/potrika-web">{UI.bn.github}</a> · MIT
        </span>
      </div>
    </footer>
  );
}

export function HomepageView({
  snapshot,
  now,
}: {
  snapshot: Snapshot | null;
  now: Date;
}) {
  if (!snapshot) {
    return (
      <div className="wrap">
        <Masthead />
        <main className="section rise d3">
          <div className="kicker">চলছে</div>
          <p className="standfirst">
            স্ন্যাপশট পাওয়া যায়নি — <code>npm run snapshot</code> চালিয়ে ডেটা তৈরি করুন।
          </p>
        </main>
        <Footer />
      </div>
    );
  }

  const items = snapshot.items;
  const pick = (ids: string[]): SnapshotItem[] =>
    ids.map((id) => items[id]).filter(Boolean);

  // strip: flagship papers first, then the rest; counts from this snapshot
  const counts: Record<string, number> = {};
  for (const it of Object.values(items)) counts[it.src] = (counts[it.src] ?? 0) + 1;
  const strip = [...SOURCES]
    .sort((a, b) => a.tier - b.tier || a.name.localeCompare(b.name))
    .slice(0, 12);
  const moreCount = Math.max(0, SOURCES.length - strip.length);

  const dateline = dhakaDateParts(now);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: UI.bn.siteName,
    description: UI.bn.tagline,
  };

  return (
    <div className="wrap">
      <Masthead />

      <div className="dateline rise d2">
        <span>{dateline.gregorian} · {dateline.bangla}</span>
        <ManualRefresh generatedAt={snapshot.generatedAt} />
        <span style={{ width: "100%", marginTop: -6, fontSize: 12.5 }}>
          {UI.bn.fetchedAt} {banglaClockTime(new Date(snapshot.generatedAt))}
        </span>
      </div>

      <nav className="section-nav rise d2" aria-label={UI.bn.navPapers}>
        <div className="row">
          <a className="active" href="#lead">{UI.bn.navLead}</a>
          <a href="#fav">{UI.bn.navFav}</a>
          <a href="#latest">{UI.bn.navLatest}</a>
          <a href="#world">{UI.bn.navWorld}</a>
          <a href="#english">{UI.bn.navEnglish}</a>
          <Link href="/papers">{UI.bn.navPapers}</Link>
        </div>
      </nav>

      <section className="section rise d3" id="lead">
        <div className="kicker">
          {UI.bn.kickerLead}
          <span style={{ flex: "none" }} />
        </div>
        <StoryRail
          items={pick(snapshot.rail).slice(0, RAIL_SIZE)}
          sources={srcById}
          now={now}
        />
      </section>

      <section className="section rise d4" id="fav">
        <div className="kicker">
          {UI.bn.kickerFav}
          <span style={{ flex: "none" }} />
        </div>
        <FavouritesSection items={pick(snapshot.favourites)} srcById={srcById} now={now} />
      </section>

      <section className="section rise d5" id="latest">
        <div className="kicker">
          {UI.bn.kickerLatest}
          <span style={{ flex: "none" }} />
        </div>
        <CategoryChips
          latestIds={snapshot.latest}
          itemsById={items}
          srcById={srcById}
          now={now}
        />
      </section>

      <section className="section rise d5" id="world">
        <div className="kicker">
          {UI.bn.kickerWorld}
          <span style={{ flex: "none" }} />
        </div>
        <div className="two-up">
          <div className="col">
            {pick(snapshot.world).slice(0, 4).map((it) => (
              <ItemRow key={it.id} item={it} s={srcById[it.src]} now={now} />
            ))}
          </div>
          <div className="col">
            {pick(snapshot.world).slice(4, 8).map((it) => (
              <ItemRow key={it.id} item={it} s={srcById[it.src]} now={now} />
            ))}
          </div>
        </div>
      </section>

      <section className="section rise d6" id="english">
        <div className="kicker">
          {UI.bn.kickerEnglish}
          <span style={{ flex: "none" }} />
        </div>
        <div className="two-up">
          <div className="col">
            {pick(snapshot.english).slice(0, 4).map((it) => (
              <ItemRow key={it.id} item={it} s={srcById[it.src]} now={now} />
            ))}
          </div>
          <div className="col">
            {pick(snapshot.english).slice(4, 8).map((it) => (
              <ItemRow key={it.id} item={it} s={srcById[it.src]} now={now} />
            ))}
          </div>
        </div>
      </section>

      <section className="section rise d6" id="papers">
        <div className="kicker">
          {UI.bn.kickerPapers}
          <span style={{ flex: "none" }} />
        </div>
        <PaperStrip sources={strip} counts={counts} moreCount={moreCount} />
      </section>

      <Footer />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
    </div>
  );
}
