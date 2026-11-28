// Shared news-item pieces (server components): the paper tile that guarantees
// every item carries a thumbnail (U20), the source-eyebrow row, the badge and
// the item row itself.
import { UI } from "@/lib/ui-strings";
import { monogramColor, monogramLetter } from "@/lib/monogram";
import { relativeTimeBn } from "@/lib/format";
import type { ReaderTier, SnapshotItem, Source } from "@/lib/types";

export function SourceMonogram({ src }: { src: Source }) {
  return (
    <span
      className="logo-dot"
      style={{ background: monogramColor(src.id) }}
      aria-hidden="true"
    >
      {monogramLetter(src.name, src.nameBn)}
    </span>
  );
}

export function Thumb({ item, s }: { item: SnapshotItem; s: Source }) {
  if (!item.image) {
    return (
      <span
        className="thumb mono"
        style={{ background: monogramColor(s.id) }}
        aria-hidden="true"
      >
        {monogramLetter(s.name, s.nameBn)}
      </span>
    );
  }
  return (
    <span className="thumb">
      {/* publisher thumbnails are never proxied through Vercel image
          optimisation (spec §16.13) */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={item.image} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" />
    </span>
  );
}

export function badgeLabel(s: Source): { text: string; read: boolean } {
  if (s.reader !== "external") return { text: UI.bn.badgeRead, read: true };
  const kind = s.feed?.kind;
  if (kind === "bing-news" || kind === "google-news" || !s.feed) {
    return { text: UI.bn.badgeExternal, read: false };
  }
  return { text: UI.bn.badgeHeadline, read: false };
}

export function Badge({ reader }: { reader: ReaderTier | "headline" }) {
  const { text, read } =
    reader === "headline"
      ? { text: UI.bn.badgeHeadline, read: false }
      : reader === "external"
        ? { text: UI.bn.badgeExternal, read: false }
        : { text: UI.bn.badgeRead, read: true };
  return <span className={`badge${read ? " read" : ""}`}>{text}</span>;
}

export function linkFor(item: SnapshotItem, s: Source): { href: string; external: boolean } {
  if (s.reader !== "external") {
    return {
      href: `/read?src=${encodeURIComponent(s.id)}&u=${encodeURIComponent(item.link)}`,
      external: false,
    };
  }
  return { href: item.link, external: true };
}

export function ItemRow({
  item,
  s,
  now,
  dupPapers,
}: {
  item: SnapshotItem;
  s: Source;
  now: Date;
  dupPapers?: string[];
}) {
  const { href, external } = linkFor(item, s);
  const when = relativeTimeBn(item.time, now);
  const { text: badgeText, read } = badgeLabel(s);
  return (
    <div className="item with-thumb">
      <div className="content">
        <div className="erow">
          <span className="eyebrow">{s.nameBn ?? s.name}</span>
          <span className="when">
            {when}
            {dupPapers && dupPapers.length > 0 ? (
              <span className="badge">
                {UI.bn.dupLabel} {dupPapers.join(", ")}
              </span>
            ) : null}
            <span className={`badge${read ? " read" : ""}`}>{badgeText}</span>
          </span>
        </div>
        <h3>
          {/* no inline text-decoration here — the .headline class already sets
              none, and the inline form would defeat the hover underline rule */}
          <a
            className="headline"
            href={href}
            {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
          >
            {item.title}
          </a>
        </h3>
      </div>
      <Thumb item={item} s={s} />
    </div>
  );
}
