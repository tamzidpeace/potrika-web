import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Masthead } from "@/components/Masthead";
import { ItemRow } from "@/components/ItemRow";
import { FavStar } from "@/components/FavStar";
import { badgeLabel, SourceMonogram } from "@/components/ItemRow";
import { outletItems } from "@/lib/outlet";
import { loadSnapshot } from "@/lib/page-data";
import { getSource, SOURCES } from "@/lib/sources";
import { UI } from "@/lib/ui-strings";

export function generateStaticParams() {
  return SOURCES.map((s) => ({ id: s.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const s = getSource(id);
  return {
    title: s ? `${s.nameBn ?? s.name} — ${UI.bn.siteName}` : UI.bn.navPapers,
    description: s ? `${s.nameBn ?? s.name} (${s.name}) — ${UI.bn.tagline}` : undefined,
  };
}

export default async function OutletPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const s = getSource(id);
  if (!s) notFound();

  const snapshot = loadSnapshot();
  const items = snapshot ? outletItems(snapshot, s.id) : [];
  const now = new Date();
  const { text: cue, read } = badgeLabel(s);

  return (
    <div className="wrap">
      <Masthead compact />
      <div className="outlet-head rise d3">
        <SourceMonogram src={s} />
        <div>
          <h1>{s.nameBn ?? s.name}</h1>
          <div className="sub">
            {s.name} ·{" "}
            <span style={{ color: "var(--red)", fontWeight: 600 }}>
              {cue !== UI.bn.badgeRead ? UI.bn.shelfOnly : cue}
            </span>
          </div>
        </div>
        <div className="actions">
          <a className="btn primary" href={s.website} target="_blank" rel="noopener noreferrer">
            {UI.bn.officialSite}
          </a>
          <Link className="btn" href="/papers">{UI.bn.allPapers}</Link>
          <FavStar sourceId={s.id} />
        </div>
      </div>

      <section className="section rise d4" style={{ borderBottom: "none", paddingTop: 0 }}>
        <div className="latest-cols">
          {items.map((it) => (
            <ItemRow key={it.id} item={it} s={s} now={now} />
          ))}
        </div>
        <p style={{ fontSize: 12.5, color: "var(--ink-faint)", marginTop: 18 }}>
          {UI.bn.readerNote}
        </p>
      </section>

      <footer className="footer rise d5">
        <div className="row">
          <span>{UI.bn.footerDisclaimer}</span>
          <span><Link href="/about">{UI.bn.howItWorks}</Link> · <Link href="/papers">{UI.bn.allPapers}</Link></span>
        </div>
      </footer>
    </div>
  );
}
