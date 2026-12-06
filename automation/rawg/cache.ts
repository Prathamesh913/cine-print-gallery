import { InMemoryTMDBCache, buildCacheKey, type TMDBCache } from "../tmdb/cache";

export type RAWGCache = TMDBCache;

/**
 * RAWG enrichment metadata reuses the TMDBMetadata shape so the Notion,
 * runner and publish stages stay provider-agnostic: `id` holds the RAWG
 * game id, `imdbId` is "" (games have no IMDb ID) and `provider` is "rawg".
 */
export { buildCacheKey };

export class InMemoryRAWGCache extends InMemoryTMDBCache {}
