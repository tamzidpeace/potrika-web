// Deterministic monogram tiles for sources without a harvested logo (U20,
// spec §12): a colour derived from the id and the first Bangla letters.

const PALETTE = [
  "#B3261E", "#1D6E5E", "#7A4A21", "#3B5BA5", "#8A2BE2", "#A03030",
  "#2F6B33", "#205072", "#5C3A80", "#8B4513", "#8C1F1F", "#444F8A",
];

export function monogramColor(id: string): string {
  let hash = 0;
  for (let i = 0; i < id.length; i += 1) {
    hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  }
  return PALETTE[hash % PALETTE.length];
}

/** First Bangla letter-cluster (consonant + vowel sign) or first Latin letter. */
export function monogramLetter(srcName: string, nameBn?: string): string {
  const name = nameBn || srcName;
  const cps = Array.from(name.trim());
  if (cps.length === 0) return "?";
  const first = cps[0];
  const second = cps[1];
  // Bengali vowel signs / nukta range: U+09BE–U+09CD, U+09D7
  if (
    second &&
    /[\u09BE\u09C0\u09C1\u09C2\u09C3\u09C4\u09C7\u09C8\u09CB\u09CC\u09CD\u09D7]/u.test(second)
  ) {
    return first + second;
  }
  return first;
}
