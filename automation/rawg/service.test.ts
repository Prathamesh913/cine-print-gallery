import { describe, expect, it } from "vitest";
import type { CinePrintDraft } from "../shared/cineprint-draft";
import { RAWGEnrichmentService } from "./service";
import { buildCacheKey, InMemoryRAWGCache } from "./cache";
import type { RAWGApiClientOptions } from "./client";
import {
  normalizeTitle,
  extractYear,
  matchesCriteria,
  rankCandidates,
  searchAndMatch,
} from "./search";

type Handler = (url: string, init?: RequestInit) => Response | Promise<Response>;

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

function makeFetch(routes: Record<string, Handler>) {
  const calls: string[] = [];
  const impl = (input: string | URL | Request, init?: RequestInit): Promise<Response> => {
    const url = typeof input === "string" ? input : input.url;
    calls.push(url);
    const path = new URL(url).pathname.replace(/^\/api/, "");
    const handler = routes[path];
    if (!handler) return Promise.resolve(jsonResponse({ detail: "Not found." }, 404));
    return Promise.resolve(handler(url, init));
  };
  return { impl, calls };
}

const silentLogger = { log: () => {}, error: () => {} };

function draft(overrides: Partial<CinePrintDraft> = {}): CinePrintDraft {
  return {
    raindropId: "1",
    title: "Elden Ring",
    year: 2022,
    mediaType: "game",
    artists: ["FromSoftware"],
    imageUrl: "https://example.com/poster.png",
    sourceUrl: "https://example.com/post",
    ...overrides,
  };
}

function makeService(routes: Record<string, Handler>, extra?: Partial<RAWGApiClientOptions>) {
  const { impl, calls } = makeFetch(routes);
  const service = new RAWGEnrichmentService({
    apiKey: "test-rawg-key",
    fetchImpl: impl as unknown as typeof fetch,
    logger: silentLogger,
    ...extra,
  });
  return { service, calls };
}

describe("RAWG cache", () => {
  it("builds game cache keys with the year", () => {
    expect(buildCacheKey("game", "Elden Ring", 2022)).toBe("game:Elden Ring|2022");
  });

  it("in-memory cache stores and returns metadata", () => {
    const cache = new InMemoryRAWGCache();
    expect(cache.has("game:Elden Ring|2022")).toBe(false);
    cache.set("game:Elden Ring|2022", {
      id: 3498,
      imdbId: "",
      genres: ["Action", "RPG"],
      slug: "elden-ring-2022",
      libraryName: "Games",
      provider: "rawg",
    });
    expect(cache.has("game:Elden Ring|2022")).toBe(true);
    expect(cache.get("game:Elden Ring|2022")?.id).toBe(3498);
  });
});

describe("RAWG search helpers", () => {
  it("normalizes titles for comparison", () => {
    expect(normalizeTitle("Elden Ring")).toBe("elden ring");
  });

  it("extracts the release year from the released date", () => {
    expect(extractYear({ id: 1, released: "2022-02-25" })).toBe(2022);
    expect(extractYear({ id: 2, released: null })).toBeNull();
    expect(extractYear({ id: 3 })).toBeNull();
  });

  it("requires year and normalized title to match", () => {
    const d = draft();
    expect(matchesCriteria({ id: 1, name: "Elden Ring", released: "2022-02-25" }, d)).toBe(true);
    expect(matchesCriteria({ id: 1, name: "Elden Ring", released: "2024-06-21" }, d)).toBe(false);
    expect(matchesCriteria({ id: 1, name: "Dark Souls", released: "2022-02-25" }, d)).toBe(false);
  });

  it("ranks candidates by confidence then ratings count", () => {
    const d = draft();
    const ranked = rankCandidates(
      [
        { id: 1, name: "Elden Ring", released: "2022-02-25", ratings_count: 1 },
        { id: 2, name: "Elden Ring", released: "2022-02-25", ratings_count: 9000 },
      ],
      d,
    );
    expect(ranked[0].id).toBe(2);
  });
});

describe("game enrichment", () => {
  it("enriches a game with full metadata from details", async () => {
    const { service, calls } = makeService({
      "/games": () =>
        jsonResponse({
          count: 1,
          results: [
            {
              id: 3498,
              slug: "elden-ring",
              name: "Elden Ring",
              released: "2022-02-25",
              genres: [{ name: "Action" }, { name: "RPG" }],
              ratings_count: 8000,
            },
          ],
        }),
      "/games/3498": () =>
        jsonResponse({
          id: 3498,
          slug: "elden-ring",
          name: "Elden Ring",
          genres: [{ name: "Action" }, { name: "RPG" }],
        }),
    });

    const result = await service.enrichDraft(draft());

    expect(result.status).toBe("enriched");
    expect(result.tmdb).toEqual({
      id: 3498,
      imdbId: "",
      genres: ["Action", "RPG"],
      slug: "elden-ring-2022",
      libraryName: "Games",
      provider: "rawg",
    });
    expect(calls.filter((c) => c.includes("/games?") || c.includes("/games?"))).toHaveLength(1);
    expect(calls.filter((c) => c.includes("/games/3498"))).toHaveLength(1);
  });

  it("sends the year as a dates range and the API key", async () => {
    let searchedUrl = "";
    const { service } = makeService({
      "/games": (url) => {
        searchedUrl = url;
        return jsonResponse({ results: [] });
      },
    });
    await service.enrichDraft(draft());
    const query = new URL(searchedUrl).searchParams;
    expect(query.get("search")).toBe("Elden Ring");
    expect(query.get("dates")).toBe("2022-01-01,2022-12-31");
    expect(query.get("key")).toBe("test-rawg-key");
  });

  it("returns needs_review when no RAWG match exists", async () => {
    const { service } = makeService({
      "/games": () => jsonResponse({ results: [] }),
    });

    const result = await service.enrichDraft(draft({ title: "Unknown Game", year: 2011 }));

    expect(result.status).toBe("needs_review");
    expect(result.reason).toContain("No RAWG match");
    expect(result.tmdb).toBeUndefined();
  });

  it("returns needs_review for ambiguous matches", async () => {
    const { service } = makeService({
      "/games": () =>
        jsonResponse({
          results: [
            { id: 1, name: "Dune", released: "2021-10-22" },
            { id: 2, name: "Dune", released: "2021-10-22" },
          ],
        }),
    });

    const result = await service.enrichDraft(draft({ title: "Dune", year: 2021 }));

    expect(result.status).toBe("needs_review");
    expect(result.reason).toContain("Ambiguous RAWG match");
  });

  it("enriches with an explicitly reviewed RAWG ID", async () => {
    const { service } = makeService({
      "/games/3498": () =>
        jsonResponse({
          id: 3498,
          slug: "elden-ring",
          name: "Elden Ring",
          genres: [{ name: "Action" }],
        }),
    });

    const result = await service.enrichDraftWithRawgId(draft(), 3498);

    expect(result.status).toBe("enriched");
    expect(result.tmdb?.id).toBe(3498);
    expect(result.tmdb?.libraryName).toBe("Games");
  });

  it("rejects an invalid reviewed RAWG ID", async () => {
    const { service } = makeService({});
    const result = await service.enrichDraftWithRawgId(draft(), 0);
    expect(result.status).toBe("needs_review");
  });

  it("caches repeat lookups", async () => {
    const { service, calls } = makeService({
      "/games": () =>
        jsonResponse({
          results: [{ id: 3498, name: "Elden Ring", released: "2022-02-25" }],
        }),
      "/games/3498": () => jsonResponse({ id: 3498, genres: [] }),
    });

    await service.enrichDraft(draft());
    await service.enrichDraft(draft({ raindropId: "2" }));

    expect(calls.filter((c) => c.includes("/games"))).toHaveLength(2);
  });

  it("requires an API key", () => {
    expect(() => new RAWGEnrichmentService({ apiKey: "" })).toThrow("RAWG_API_KEY is required");
  });
});

describe("searchAndMatch", () => {
  it("matches a single exact candidate", async () => {
    const fake = {
      searchGames: async () => [{ id: 3498, name: "Elden Ring", released: "2022-02-25" }],
      getDetails: async () => ({ genres: [] as string[] }),
    };
    const outcome = await searchAndMatch(fake, draft());
    expect(outcome.status).toBe("match");
  });
});
