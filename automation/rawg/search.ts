import type { RAWGClient, RAWGGameResult } from "./client";
import type { CinePrintDraft } from "../shared/cineprint-draft";

export function normalizeTitle(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function extractYear(result: RAWGGameResult): number | null {
  if (!result.released) return null;
  const year = Number(result.released.slice(0, 4));
  return Number.isFinite(year) ? year : null;
}

export function matchesCriteria(
  result: RAWGGameResult,
  draft: Pick<CinePrintDraft, "title" | "year">,
): boolean {
  const year = extractYear(result);
  if (year === null || year !== draft.year) return false;

  const candidateTitle = result.name ?? "";
  return normalizeTitle(candidateTitle) === normalizeTitle(draft.title);
}

export function scoreCandidate(
  result: RAWGGameResult,
  draft: Pick<CinePrintDraft, "title" | "year">,
): number {
  let score = 0;
  if (normalizeTitle(result.name ?? "") === normalizeTitle(draft.title)) {
    score += 0.6;
  }
  if (extractYear(result) === draft.year) {
    score += 0.3;
  }
  if ((result.ratings_count ?? 0) > 50) {
    score += 0.05;
  }
  if ((result.popularity ?? 0) > 10) {
    score += 0.05;
  }
  return score;
}

export function rankCandidates(
  candidates: RAWGGameResult[],
  draft: Pick<CinePrintDraft, "title" | "year">,
): RAWGGameResult[] {
  return [...candidates].sort(
    (a, b) =>
      scoreCandidate(b, draft) - scoreCandidate(a, draft) ||
      (b.ratings_count ?? 0) - (a.ratings_count ?? 0),
  );
}

export interface SearchMatch {
  candidate: RAWGGameResult;
  confidence: number;
}

export type SearchOutcome =
  | { status: "match"; match: SearchMatch }
  | { status: "none" }
  | { status: "ambiguous"; candidates: RAWGGameResult[] };

export async function searchAndMatch(
  client: RAWGClient,
  draft: CinePrintDraft,
): Promise<SearchOutcome> {
  const results = await client.searchGames({ title: draft.title, year: draft.year });

  const candidates = results.filter((result) => matchesCriteria(result, draft));
  if (candidates.length === 0) return { status: "none" };

  const ranked = rankCandidates(candidates, draft);
  if (ranked.length === 1) {
    return {
      status: "match",
      match: { candidate: ranked[0], confidence: scoreCandidate(ranked[0], draft) },
    };
  }

  return { status: "ambiguous", candidates: ranked };
}
