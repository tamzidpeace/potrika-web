// Favourites (U22, spec §14/§16.23): localStorage-only — no accounts, nothing
// sent to a server. Clearing site data resets to the default list.
import { DEFAULT_FAVOURITE_IDS } from "./rank";

export const FAVOURITES_KEY = "potrika-favourites";
export { DEFAULT_FAVOURITE_IDS };

export function getFavourites(): string[] {
  try {
    const raw = localStorage.getItem(FAVOURITES_KEY);
    if (!raw) return [...DEFAULT_FAVOURITE_IDS];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as string[]) : [...DEFAULT_FAVOURITE_IDS];
  } catch {
    return [...DEFAULT_FAVOURITE_IDS];
  }
}

export function setFavourites(ids: string[]): void {
  localStorage.setItem(FAVOURITES_KEY, JSON.stringify(ids));
}

export function toggleFavourite(id: string): boolean {
  const current = getFavourites();
  const has = current.includes(id);
  const next = has ? current.filter((x) => x !== id) : [...current, id];
  setFavourites(next);
  return !has;
}
