// Hero lead — the hour's #1 story as one big rounded card (Mobbin: Brink's
// full-bleed image card + Yahoo Finance's hero). Image edge-to-edge with a
// bottom gradient, source/time pills and the serif headline on top; without
// an image it degrades to a dark typographic panel (NYT front-page style).
import { relativeTimeBn } from "@/lib/format";
import { UI } from "@/lib/ui-strings";
import type { SnapshotItem, Source } from "@/lib/types";
import { linkFor } from "./ItemRow";

export function HeroLead({
  item,
  s,
  now,
}: {
  item: SnapshotItem;
  s: Source;
  now: Date;
}) {
  const { href, external } = linkFor(item, s);
  const when = relativeTimeBn(item.time, now);
  return (
    <a
      className={`hero-card${item.image ? "" : " bare"}`}
      href={href}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
    >
      {item.image ? (
        // eslint-disable-next-line @next/next/no-img-element -- publisher-host image
        <img className="hero-media" src={item.image} alt="" referrerPolicy="no-referrer" />
      ) : null}
      <div className="hero-grad" aria-hidden="true" />
      <div className="hero-pills">
        <span className="pill">{s.nameBn ?? s.name}</span>
        <span className="pill">{when}</span>
      </div>
      <div className="hero-copy">
        <h2>{item.title}</h2>
        {item.summary ? <p>{item.summary}</p> : null}
        <span className="hero-go">{UI.bn.storyRead}</span>
      </div>
    </a>
  );
}
