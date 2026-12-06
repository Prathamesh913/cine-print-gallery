import type { MediaType, TMDBMetadata } from "./types";

export function slugifyTitle(title: string, year: number): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `${slug}-${year}`;
}

export function libraryNameFor(mediaType: MediaType): "Movies" | "TV Shows" | "Games" {
  if (mediaType === "show") return "TV Shows";
  if (mediaType === "game") return "Games";
  return "Movies";
}

export interface MapMetadataInput {
  draftTitle: string;
  draftYear: number;
  mediaType: MediaType;
  tmdbId: number;
  imdbId: string;
  genres: string[];
  provider?: "tmdb" | "rawg";
}

export function mapToMetadata(input: MapMetadataInput): TMDBMetadata {
  return {
    id: input.tmdbId,
    imdbId: input.imdbId,
    genres: input.genres,
    slug: slugifyTitle(input.draftTitle, input.draftYear),
    libraryName: libraryNameFor(input.mediaType),
    provider: input.provider ?? "tmdb",
  };
}
