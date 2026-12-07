/**
 * Trending scoring — pure, testable. Pins weigh 3x (explicit intent),
 * public-collection inclusions 2x (curatorial signal).
 */

export interface TrendingScore {
  posterId: string;
  likeCount: number;
  collectionCount: number;
  score: number;
}

export function scoreTrending(
  likeCounts: Record<string, number>,
  collectionFreq: Record<string, number>,
): TrendingScore[] {
  const ids = new Set([...Object.keys(likeCounts), ...Object.keys(collectionFreq)]);
  return [...ids]
    .map((posterId) => {
      const likeCount = likeCounts[posterId] ?? 0;
      const collectionCount = collectionFreq[posterId] ?? 0;
      return { posterId, likeCount, collectionCount, score: likeCount * 3 + collectionCount * 2 };
    })
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score || b.likeCount - a.likeCount);
}
