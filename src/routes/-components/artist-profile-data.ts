import { slugifyArtist, type Poster } from "@/lib/posters";

export type ArtistSort = "newest" | "oldest" | "title";

export const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B6B]";

/** Distinct poster styles with counts, ordered by frequency then name. */
export function artistStyles(posters: Poster[]): [string, number][] {
  const counts = new Map<string, number>();
  for (const poster of posters) {
    const style = (poster.style ?? "").trim();
    if (style) counts.set(style, (counts.get(style) ?? 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

export function sortArtistPosters(posters: Poster[], sort: ArtistSort): Poster[] {
  const list = [...posters];
  if (sort === "title") return list.sort((a, b) => a.title.localeCompare(b.title));
  if (sort === "oldest") return list.sort((a, b) => (a.year || 0) - (b.year || 0));
  return list.sort((a, b) => (b.year || 0) - (a.year || 0));
}

/** Other artists credited across the subset — honest co-credit navigation only. */
export function contextualCoArtists(
  posters: Poster[],
  artistName: string,
  slug: string,
): { slug: string; name: string }[] {
  const seen = new Map<string, string>();
  for (const poster of posters) {
    for (const artist of poster.artists ?? []) {
      const name = artist.name.trim();
      const nameSlug = slugifyArtist(name);
      if (
        !name ||
        nameSlug === "unknown" ||
        nameSlug === slug ||
        name.toLowerCase() === "unknown" ||
        name.toLowerCase() === artistName.toLowerCase()
      ) {
        continue;
      }
      if (!seen.has(nameSlug)) seen.set(nameSlug, name);
    }
  }
  return [...seen.entries()].map(([coSlug, name]) => ({ slug: coSlug, name }));
}

/** Data-derived description naming the artist and the poster styles/themes in their work. */
export function artistDescription(artistName: string, posters: Poster[]): string {
  const styles = artistStyles(posters).map(([style]) => style.toLowerCase());
  const stylePhrase =
    styles.length === 0
      ? "alternative film posters"
      : styles.length === 1
        ? `${styles[0]} alternative film posters`
        : `${styles.slice(0, -1).join(", ")} and ${styles[styles.length - 1]} alternative film posters`;

  const genres = new Set<string>();
  for (const poster of posters) {
    for (const genre of poster.genre ?? []) {
      const g = genre.trim();
      if (g) genres.add(g.toLowerCase());
    }
  }
  const genrePhrase =
    genres.size > 0 ? ` across ${[...genres].slice(0, 2).join(" and ")} themes` : "";

  return `${artistName} creates ${stylePhrase}${genrePhrase}.`;
}
