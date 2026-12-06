import type { CinePrintDraft } from "../shared/cineprint-draft";
import { RAWGApiClient, type RAWGClient } from "./client";
import { InMemoryRAWGCache, buildCacheKey, type RAWGCache } from "./cache";
import { extractYear, searchAndMatch } from "./search";
import { mapToMetadata } from "../tmdb/mapper";
import type { EnrichedDraft, TMDBMetadata } from "../tmdb/types";

export interface RAWGEnrichmentServiceOptions {
  apiKey: string;
  baseUrl?: string;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
  cache?: RAWGCache;
  logger?: Pick<Console, "log" | "error">;
}

export function getRAWGApiKey(): string {
  return process.env.RAWG_API_KEY?.trim() ?? "";
}

export function createRAWGEnrichmentService(
  options?: Omit<RAWGEnrichmentServiceOptions, "apiKey">,
): RAWGEnrichmentService {
  return new RAWGEnrichmentService({ ...options, apiKey: getRAWGApiKey() });
}

export class RAWGEnrichmentService {
  readonly cache: RAWGCache;
  private readonly client: RAWGClient;
  private readonly logger: Pick<Console, "log" | "error">;

  constructor(options: RAWGEnrichmentServiceOptions) {
    if (!options.apiKey) {
      throw new Error("RAWG_API_KEY is required");
    }
    this.logger = options.logger ?? console;
    this.cache = options.cache ?? new InMemoryRAWGCache();
    this.client = new RAWGApiClient({
      apiKey: options.apiKey,
      baseUrl: options.baseUrl,
      timeoutMs: options.timeoutMs,
      fetchImpl: options.fetchImpl,
    });
  }

  async enrichDraft(draft: CinePrintDraft): Promise<EnrichedDraft> {
    const key = buildCacheKey(draft.mediaType, draft.title, draft.year);
    const cached = this.cache.get(key);
    if (cached) {
      this.printMatch(draft, cached, true);
      return { ...draft, status: "enriched", tmdb: cached };
    }

    try {
      const outcome = await searchAndMatch(this.client, draft);

      if (outcome.status === "none") {
        this.printReview(draft, "No RAWG match found");
        return { ...draft, status: "needs_review", reason: "No RAWG match found" };
      }

      if (outcome.status === "ambiguous") {
        const summary = outcome.candidates
          .map((c) => {
            const year = extractYear(c);
            return `${c.name ?? String(c.id)}${year !== null ? ` (${year})` : ""}`;
          })
          .join(", ");
        this.printReview(draft, `Ambiguous RAWG results: ${summary}`);
        return {
          ...draft,
          status: "needs_review",
          reason: `Ambiguous RAWG match: ${summary}`,
        };
      }

      const { candidate } = outcome.match;
      const details = await this.client.getDetails(candidate.id);

      const metadata = mapToMetadata({
        draftTitle: draft.title,
        draftYear: draft.year,
        mediaType: draft.mediaType,
        tmdbId: candidate.id,
        imdbId: "",
        genres: details.genres,
        provider: "rawg",
      });

      this.cache.set(key, metadata);
      this.printMatch(draft, metadata, false);
      return { ...draft, status: "enriched", tmdb: metadata };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      this.logger.error(`✗ RAWG error for "${draft.title}": ${message}`);
      return { ...draft, status: "failed", reason: message };
    }
  }

  /**
   * Enriches using an explicitly reviewed RAWG identity. This is only used after
   * a human resolves an ambiguous match; the pipeline never calls it on its own.
   */
  async enrichDraftWithRawgId(draft: CinePrintDraft, rawgId: number): Promise<EnrichedDraft> {
    if (!Number.isInteger(rawgId) || rawgId <= 0) {
      return { ...draft, status: "needs_review", reason: "Reviewed RAWG ID is invalid" };
    }

    const key = buildCacheKey(draft.mediaType, draft.title, draft.year);
    try {
      const details = await this.client.getDetails(rawgId);

      const metadata = mapToMetadata({
        draftTitle: draft.title,
        draftYear: draft.year,
        mediaType: draft.mediaType,
        tmdbId: rawgId,
        imdbId: "",
        genres: details.genres,
        provider: "rawg",
      });

      this.cache.set(key, metadata);
      this.printMatch(draft, metadata, false);
      return { ...draft, status: "enriched", tmdb: metadata };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      this.logger.error(`✗ RAWG error for "${draft.title}": ${message}`);
      return { ...draft, status: "failed", reason: message };
    }
  }

  async enrichDrafts(drafts: CinePrintDraft[]): Promise<EnrichedDraft[]> {
    const results: EnrichedDraft[] = [];
    for (const draft of drafts) {
      results.push(await this.enrichDraft(draft));
    }
    return results;
  }

  private printMatch(draft: CinePrintDraft, metadata: TMDBMetadata, cacheHit: boolean): void {
    const log = this.logger.log.bind(this.logger);
    log("✓ RAWG Match");
    log("");
    log("Title");
    log(draft.title);
    if (cacheHit) {
      log("");
      log("Cache");
      log("HIT");
      log("");
      return;
    }
    log("");
    log("RAWG ID");
    log(String(metadata.id));
    log("");
    log("Genres");
    for (const genre of metadata.genres) {
      log(genre);
    }
    log("");
    log("Library");
    log(metadata.libraryName);
    log("");
    log("Slug");
    log(metadata.slug);
    log("");
    log("Cache");
    log("MISS");
    log("");
  }

  private printReview(draft: CinePrintDraft, reason: string): void {
    const log = this.logger.log.bind(this.logger);
    log("⚠ Needs review");
    log("");
    log("Title");
    log(draft.title);
    log("");
    log("Reason");
    log(reason);
    log("");
  }
}
