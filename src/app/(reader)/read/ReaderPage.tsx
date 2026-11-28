// The /read document body (both kinds): masthead-lite, reader-bar with outlet
// monogram + original link + theme switch, article body (sanitised html) or
// the headline-summary card, copyright note, prev/next and related list.
// Server component — interactivity lives in the small client pieces
// (ThemeSwitch, ReaderNav/ReadProgress); no inline scripts, so the page works
// under the strict nonce CSP set by src/middleware.ts.
import Link from "next/link";
import { Masthead } from "@/components/Masthead";
import { ReaderNav, ReadProgress } from "@/components/ReaderNav";
import { SourceMonogram } from "@/components/ItemRow";
import { ThemeSwitch } from "@/components/ThemeSwitch";
import { relativeTimeBn } from "@/lib/format";
import { UI } from "@/lib/ui-strings";
import type { Source } from "@/lib/types";

export interface ReaderPageProps {
  kind: "article" | "summary";
  /** the original article URL — canonical + original link */
  canonical: string;
  src: Source;
  headline: string;
  time: string | null;
  heroImage: string | null;
  /** article kind: sanitised body html */
  html?: string;
  /** summary kind: feed summary text */
  summary?: string;
  now: Date;
  prev: { id: string; title: string; href: string } | null;
  next: { id: string; title: string; href: string } | null;
  relatedItems: { title: string; href: string; source: Source; time: string | null }[];
}

export function ReaderPage(p: ReaderPageProps) {
  const outlet = p.src.nameBn ?? p.src.name;
  const when = p.time ? relativeTimeBn(p.time, p.now) : null;

  return (
    <div data-reader-kind={p.kind}>
      <ReadProgress />
      <div className="wrap">
        <Masthead compact />

        <div className="reader-bar rise d2">
          <SourceMonogram src={p.src} />
          <span>
            <strong>{outlet}</strong>
            <span className="where"> · {p.src.name}</span>
          </span>
          <ThemeSwitch />
          <a className="orig btn primary" href={p.canonical} target="_blank" rel="noopener noreferrer">
            {UI.bn.original}
          </a>
        </div>

        {p.kind === "article" ? (
          <article className="reader-article rise d3">
            <div className="meta erow">
              <span className="eyebrow">{outlet}</span>
              {when && <span className="when">{when}</span>}
            </div>
            <h1>{p.headline}</h1>
            {p.heroImage && (
              <figure className="figure">
                {/* eslint-disable-next-line @next/next/no-img-element -- publisher-host images; lazy + no-referrer */}
                <img src={p.heroImage} alt="" loading="lazy" referrerPolicy="no-referrer" />
              </figure>
            )}
            <div className="body" dangerouslySetInnerHTML={{ __html: p.html ?? "" }} />
          </article>
        ) : (
          <section className="reader-article rise d3">
            <div className="summary-card">
              <div className="erow">
                <span className="eyebrow">{outlet}</span>
                {when && <span className="when">{when}</span>}
              </div>
              <h1>{p.headline}</h1>
              {p.heroImage && (
                // eslint-disable-next-line @next/next/no-img-element -- publisher-host image; lazy + no-referrer
                <img
                  src={p.heroImage}
                  alt=""
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  style={{ width: "100%", marginBottom: 16 }}
                />
              )}
              {p.summary && <p>{p.summary}</p>}
              <a className="btn primary" href={p.canonical} target="_blank" rel="noopener noreferrer">
                {UI.bn.original}
              </a>
            </div>
            <p style={{ maxWidth: 640, margin: "18px auto 0", fontSize: 12.5, color: "var(--ink-faint)" }}>
              যেসব পত্রিকা সার্ভার থেকে পড়তে দেয় না (রোবট-প্রতিরোধ), সেগুলোর খবর এভাবে
              শিরোনাম-সারাংশ কার্ডে দেখানো হয়, ক্লিকে সরাসরি পত্রিকার সাইট।
            </p>
          </section>
        )}

        <div className="reader-note rise d4">{UI.bn.readerNote}</div>

        {(p.prev || p.next) && (
          <div className="rise d5" style={{ paddingBottom: 34 }}>
            <ReaderNav prev={p.prev} next={p.next} />
          </div>
        )}

        {p.relatedItems.length > 0 && (
          <section className="rise d5" style={{ maxWidth: 640, margin: "0 auto", paddingBottom: 46 }}>
            <div className="kicker">{UI.bn.related}</div>
            <div className="related-list">
              {p.relatedItems.map((r) => (
                <div className="item" key={r.href}>
                  <Link className="headline" href={r.href} style={{ fontSize: 17.5 }}>
                    {r.title}
                  </Link>
                  <div className="when">
                    {r.source.nameBn ?? r.source.name}
                    {r.time && relativeTimeBn(r.time, p.now)
                      ? ` · ${relativeTimeBn(r.time, p.now)}`
                      : ""}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        <footer className="footer rise d6">
          <div className="row">
            <span>{UI.bn.footerDisclaimer}</span>
            <span>
              <Link href="/">হোমপেজ</Link> · <Link href="/papers">{UI.bn.allPapers}</Link>
            </span>
          </div>
        </footer>
      </div>
    </div>
  );
}
