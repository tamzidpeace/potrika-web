// Paper tile: the harvested real logo where the build got one, the live
// monogram tile elsewhere (works in both server and client components).
import { monogramColor, monogramLetter } from "@/lib/monogram";
import { hasLogo } from "@/lib/logo-manifest";
import type { Source } from "@/lib/types";

export function SourceLogo({
  src,
  size = 40,
  fontPx,
}: {
  src: Source;
  /** css side of the square tile */
  size?: number;
  /** monogram letter size; defaults relative to the tile */
  fontPx?: number;
}) {
  if (hasLogo(src.id)) {
    return (
      <span
        className="logo-dot real"
        style={{ width: size, height: size }}
        aria-hidden="true"
      >
        {/* our own build-time asset — eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/logos/${src.id}-96.png`} alt="" loading="lazy" decoding="async" />
      </span>
    );
  }
  return (
    <span
      className="logo-dot"
      style={{ background: monogramColor(src.id), width: size, height: size, fontSize: fontPx ?? Math.round(size * 0.52) }}
      aria-hidden="true"
    >
      {monogramLetter(src.name, src.nameBn)}
    </span>
  );
}
