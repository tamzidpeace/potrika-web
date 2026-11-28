// The brand masthead (U27): the app's own folded-newspaper P mark beside the
// পত্রিকা wordmark — the original navy art in light mode, a recoloured cream
// twin (transparent fold cutlines, `npm run brand`) in dark.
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
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="mk-dark" src="/brand/mark-dark.png" alt={UI.bn.siteName} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="mk-light" src="/brand/mark-light.png" alt="" />
        </span>
        {UI.bn.siteName}
        <span className="dari">।</span>
      </Link>
      <p className="tagline">{UI.bn.tagline}</p>
    </header>
  );
}
