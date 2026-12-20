export type MediaType = "movie" | "show" | "game";

export interface CinePrintDraft {
  raindropId: string;
  title: string;
  year: number;
  mediaType: MediaType;
  artists: string[];
  imageUrl: string;
  sourceUrl: string;
  /**
   * Canonical catalogue identity. Set by the automated ingestion pipeline so a
   * new Notion draft resolves deterministically during publishing. Omitted by
   * the legacy manual import, whose behaviour must stay unchanged.
   */
  posterId?: string;
  /**
   * Visual poster style classified automatically during ingestion (e.g.
   * Illustrated, Minimalist, Painted). Optional so legacy callers remain valid.
   */
  style?: string;
}
