import type { CinePrintDraft } from "../shared/cineprint-draft";

export type MediaType = CinePrintDraft["mediaType"];

export interface TMDBMetadata {
  id: number;
  imdbId: string;
  genres: string[];
  slug: string;
  libraryName: "Movies" | "TV Shows" | "Games";
  /**
   * Which provider produced this record. Movies/shows come from TMDB;
   * games come from RAWG and store the RAWG id in `id` (the Notion
   * "TMDB ID" property is reused as the external-provider ID column).
   * Games have no IMDb ID, so `imdbId` is "" for them.
   */
  provider?: "tmdb" | "rawg";
}

export type EnrichmentStatus = "parsed" | "enriched" | "needs_review" | "failed";

export interface EnrichmentOutcome {
  status: EnrichmentStatus;
  tmdb?: TMDBMetadata;
  reason?: string;
}

export interface EnrichedDraft extends CinePrintDraft, EnrichmentOutcome {}
