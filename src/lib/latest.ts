import type { Poster } from "./posters";

export const LATEST_LIMIT = 10;

function addedAtMs(poster: Poster): number | null {
  if (!poster.createdAt) return null;
  const parsed = Date.parse(poster.createdAt);
  return Number.isFinite(parsed) ? parsed : null;
}

/**
 * The newest additions to the catalogue. Posters with a recorded creation
 * time come first (newest first); legacy documents without one follow,
 * ordered by id so the result is deterministic.
 */
export function selectLatestPosters(
  posters: readonly Poster[],
  limit: number = LATEST_LIMIT,
): Poster[] {
  return posters
    .map((poster) => ({ poster, addedAt: addedAtMs(poster) }))
    .sort((a, b) => {
      if (a.addedAt !== null && b.addedAt !== null) {
        if (b.addedAt !== a.addedAt) return b.addedAt - a.addedAt;
      } else if (a.addedAt !== null) {
        return -1;
      } else if (b.addedAt !== null) {
        return 1;
      }
      return a.poster.id < b.poster.id ? -1 : a.poster.id > b.poster.id ? 1 : 0;
    })
    .slice(0, Math.max(0, limit))
    .map((entry) => entry.poster);
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** UTC calendar date for display, identical on server and client. */
export function formatAddedDate(createdAt?: string | null): string | null {
  if (!createdAt) return null;
  const ms = Date.parse(createdAt);
  if (!Number.isFinite(ms)) return null;
  const date = new Date(ms);
  return `${MONTHS[date.getUTCMonth()]} ${date.getUTCDate()}, ${date.getUTCFullYear()}`;
}
