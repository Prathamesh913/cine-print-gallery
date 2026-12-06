import type { CinePrintDraft } from "../shared/cineprint-draft";
import type { TMDBMetadata } from "../tmdb/types";

export type { TMDBMetadata as GameMetadata };

export type GameDraft = Extract<CinePrintDraft, { mediaType: "game" }>;
