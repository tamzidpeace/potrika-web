// Professional shared footer (user round 2026-11-28): brand + section links +
// project links over a legal bar. Rendered on every (main) page; the reader
// keeps its own compact reader-foot.
import Link from "next/link";
import { UI } from "@/lib/ui-strings";

const SECTIONS: { id: string; label: string }[] = [
  { id: "lead", label: UI.bn.navLead },
  { id: "fav", label: UI.bn.navFav },
  { id: "latest", label: UI.bn.navLatest },
  { id: "world", label: UI.bn.navWorld },
  { id: "english", label: UI.bn.navEnglish },
];

export function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="footer-prof rise">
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
          <p className="fine">{UI.bn.adFree}</p>
        </div>
        <nav aria-label={UI.bn.footerSections}>
          <h4>{UI.bn.footerSections}</h4>
          <ul>
            {SECTIONS.map(({ id, label }) => (
              <li key={id}>
                <Link href={`/#${id}`}>{label}</Link>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-label={UI.bn.footerProject}>
          <h4>{UI.bn.footerProject}</h4>
          <ul>
            <li><Link href="/papers">{UI.bn.allPapers}</Link></li>
            <li><Link href="/about">{UI.bn.howItWorks}</Link></li>
            <li>
              <a href="https://github.com/tamzidpeace/potrika-web" target="_blank" rel="noopener noreferrer">
                {UI.bn.github}
              </a>
            </li>
          </ul>
        </nav>
      </div>
      <div className="legal">
        <span>© {year} {UI.bn.siteName}</span>
        <span>{UI.bn.footerDisclaimer}</span>
        <span>MIT</span>
      </div>
    </footer>
  );
}
