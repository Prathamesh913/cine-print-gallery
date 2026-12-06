/**
 * RAWG Video Games Database API client.
 *
 * RAWG plays the same role for games that TMDB plays for movies/shows:
 * title+year search → exact-match ranking → details for genres.
 * Auth is a simple `key` query parameter (no OAuth).
 *
 * Docs: https://api.rawg.io/docs/
 */

export interface RAWGGameResult {
  id: number;
  slug?: string;
  name?: string;
  released?: string | null;
  genres?: Array<{ name?: string }>;
  background_image?: string | null;
  popularity?: number;
  ratings_count?: number;
}

export interface RAWGSearchResponse {
  count?: number;
  results?: RAWGGameResult[];
}

export interface RAWGGameDetails {
  id: number;
  slug?: string;
  name?: string;
  released?: string | null;
  genres?: Array<{ name?: string }>;
}

export interface RAWGDetails {
  genres: string[];
}

export interface RAWGClient {
  searchGames(query: { title: string; year: number }): Promise<RAWGGameResult[]>;
  getDetails(id: number): Promise<RAWGDetails>;
}

export class RAWGError extends Error {
  constructor(
    message: string,
    readonly cause?: unknown,
  ) {
    super(message);
    this.name = "RAWGError";
  }
}

export class RAWGAuthError extends RAWGError {}
export class RAWGRateLimitError extends RAWGError {}
export class RAWGTimeoutError extends RAWGError {}
export class RAWGNetworkError extends RAWGError {}
export class RAWGHttpError extends RAWGError {}

export interface RAWGApiClientOptions {
  apiKey: string;
  baseUrl?: string;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
}

export const RAWG_API_BASE_URL = "https://api.rawg.io/api";

function isAbortError(err: unknown): boolean {
  return (
    (err instanceof DOMException && err.name === "AbortError") ||
    (err instanceof Error && err.name === "AbortError")
  );
}

export class RAWGApiClient implements RAWGClient {
  constructor(private readonly options: RAWGApiClientOptions) {}

  async searchGames(query: { title: string; year: number }): Promise<RAWGGameResult[]> {
    const data = await this.request<RAWGSearchResponse>("/games", {
      search: query.title,
      dates: `${query.year}-01-01,${query.year}-12-31`,
      page_size: 20,
    });
    return data.results ?? [];
  }

  async getDetails(id: number): Promise<RAWGDetails> {
    const details = await this.request<RAWGGameDetails>(`/games/${id}`, {});
    return {
      genres: (details.genres ?? []).map((g) => g.name ?? "").filter(Boolean),
    };
  }

  private async request<T>(path: string, params: Record<string, string | number>): Promise<T> {
    const {
      apiKey,
      baseUrl = RAWG_API_BASE_URL,
      timeoutMs = 10_000,
      fetchImpl = fetch,
    } = this.options;

    const url = new URL(`${baseUrl}${path}`);
    url.searchParams.set("key", apiKey);
    for (const [key, value] of Object.entries(params)) {
      url.searchParams.set(key, String(value));
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    let response: Response;
    try {
      response = await fetchImpl(url.toString(), {
        method: "GET",
        headers: { accept: "application/json" },
        signal: controller.signal,
      });
    } catch (err) {
      if (isAbortError(err)) {
        throw new RAWGTimeoutError(`RAWG request timed out after ${timeoutMs}ms`);
      }
      throw new RAWGNetworkError("RAWG network request failed", err);
    } finally {
      clearTimeout(timer);
    }

    if (response.status === 401 || response.status === 403) {
      throw new RAWGAuthError(`RAWG API key rejected (HTTP ${response.status})`);
    }
    if (response.status === 429) {
      throw new RAWGRateLimitError("RAWG API rate limit exceeded (HTTP 429)");
    }
    if (!response.ok) {
      throw new RAWGHttpError(`RAWG API request failed (HTTP ${response.status})`);
    }

    return (await response.json()) as T;
  }
}
