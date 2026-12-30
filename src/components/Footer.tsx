// Interactive shared footer (user round 3, after the Awwwards-pattern pass):
// newspaper ticker strip → link columns with slide-underline hovers → giant
// clipped wordmark → legal bar, plus a floating back-to-top pill. Rendered on
// every (main) page; the reader keeps its own compact reader-foot.
import Link from "next/link";
import { BackToTop } from "./BackToTop";
import { SOURCES } from "@/lib/sources";
import { UI } from "@/lib/ui-strings";

const SECTIONS: { id: string; label: string }[] = [
  { id: "lead", label: UI.bn.navLead },
  { id: "fav", label: UI.bn.navFav },
  { id: "latest", label: UI.bn.navLatest },
  { id: "world", label: UI.bn.navWorld },
  { id: "english", label: UI.bn.navEnglish },
];

const TICKER = SOURCES.map((s) => s.nameBn ?? s.name);

export function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="footer-prof rise">
      <div className="foot-ticker" aria-hidden="true">
        <div className="ticker-track">
          {[0, 1].map((half) => (
            <div className="ticker-half" key={half}>
              {TICKER.map((name, i) => (
                <span className="tk" key={`${half}-${i}`}>
                  {name}
                  <i>◆</i>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      <div className="cols">
        <div className="brand-col">
          <span className="brand-line">
            <span className="brand-mark">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="mk-dark" src="/brand/mark-dark.png" alt={UI.bn.siteName} />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="mk-light" src="/brand/mark-light.png" alt="" />
            </span>
            {UI.bn.siteName}
          </span>
          <p>{UI.bn.tagline}</p>
          <p className="fine">{UI.bn.adFree} · {UI.bn.footerUpdated}</p>
          <a
            className="icon-btn"
            href="https://github.com/tamzidpeace/potrika-web"
            target="_blank"
            rel="noopener noreferrer"
            aria-label={UI.bn.github}
          >
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M12 .5A11.5 11.5 0 0 0 .5 12a11.5 11.5 0 0 0 7.86 10.92c.58.1.79-.25.79-.56v-2c-3.2.7-3.87-1.54-3.87-1.54-.53-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.23-1.28-5.23-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11 11 0 0 1 5.79 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.24 2.76.12 3.05.74.81 1.18 1.83 1.18 3.09 0 4.41-2.69 5.38-5.25 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.2.67.8.56A11.5 11.5 0 0 0 23.5 12 11.5 11.5 0 0 0 12 .5z" />
            </svg>
          </a>
        </div>
        <nav aria-label={UI.bn.footerSections}>
          <h4>{UI.bn.footerSections}</h4>
          <ul>
            {SECTIONS.map(({ id, label }) => (
              <li key={id}>
                <Link className="flink" href={`/#${id}`}>{label}</Link>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-label={UI.bn.footerProject}>
          <h4>{UI.bn.footerProject}</h4>
          <ul>
            <li><Link className="flink" href="/papers">{UI.bn.allPapers}</Link></li>
            <li><Link className="flink" href="/about">{UI.bn.howItWorks}</Link></li>
            <li>
              <a className="flink" href="https://github.com/tamzidpeace/potrika-web" target="_blank" rel="noopener noreferrer">
                {UI.bn.github}
              </a>
            </li>
          </ul>
        </nav>
      </div>

      <div className="foot-word" aria-hidden="true">পত্রিকা</div>

      <div className="legal">
        <span>© {year} {UI.bn.siteName}</span>
        <span>{UI.bn.footerDisclaimer}</span>
        <span style={{ fontVariantNumeric: "tabular-nums" }}>
          <span data-my-analytics-count>—</span> visits
        </span>
        <span>MIT</span>
      </div>

      <BackToTop />
    </footer>
  );
}
