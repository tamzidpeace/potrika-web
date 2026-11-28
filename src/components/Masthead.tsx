// The brand masthead (U27): the app's own folded-newspaper P mark beside the
// পত্রিকা wordmark. The mark is a CSS mask tinted with var(--ink), so it
// always matches the wordmark exactly in both themes (a fixed cream PNG read
// as muddy beige on dark — user round 3).
import Link from "next/link";
import { UI } from "@/lib/ui-strings";
import { ThemeSwitch } from "./ThemeSwitch";

export function Masthead({ compact = false }: { compact?: boolean }) {
  return (
    <header className={`masthead${compact ? " compact" : ""} rise d2`}>
      <div className="topline rise d1">
        <span>{UI.bn.banglaEdition}</span>
        <span className="links">
          <ThemeSwitch />
        </span>
      </div>
      <Link className="nameplate brand" href="/">
        <span className="brand-mark">
          <span className="mk" aria-hidden="true" />
        </span>
        {UI.bn.siteName}
        <span className="dari">।</span>
      </Link>
      <p className="tagline">{UI.bn.tagline}</p>
    </header>
  );
}
