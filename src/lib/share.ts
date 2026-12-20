import { SITE_ORIGIN } from "./seo";

/**
 * Viral share helpers — client-safe, pure URL builders.
 * Every outbound link carries UTM so growth is measurable,
 * and every surface points back to a canonical CinePrint URL.
 */

export type ShareMedium = "poster" | "ticket" | "collection" | "latest" | "trending";

export function buildPosterShareUrl(posterId: string, medium: ShareMedium = "poster"): string {
  return `${SITE_ORIGIN}/poster/${posterId}?utm_source=share&utm_medium=${medium}&utm_campaign=poster`;
}

export function buildCollectionShareUrl(
  collectionId: string,
  medium: ShareMedium = "collection",
): string {
  return `${SITE_ORIGIN}/c/${collectionId}?utm_source=share&utm_medium=${medium}&utm_campaign=collection`;
}

export function buildLatestShareUrl(): string {
  return `${SITE_ORIGIN}/latest?utm_source=share&utm_medium=latest&utm_campaign=latest`;
}

// Trending page is temporarily disabled (not enough data yet); restore alongside
// the commented-out route in src/routes/-trending.tsx.
// export function buildTrendingShareUrl(): string {
//   return `${SITE_ORIGIN}/trending?utm_source=share&utm_medium=trending&utm_campaign=trending`;
// }

export function posterShareText(title: string, artist: string): string {
  const by = artist && artist.toLowerCase() !== "unknown" ? ` by ${artist}` : "";
  return `${title}${by} — alternative poster on CinePrint`;
}

export function collectionShareText(name: string, count: number): string {
  return `${name} — ${count} poster${count === 1 ? "" : "s"} curated on CinePrint`;
}

export function xShareUrl(url: string, text: string): string {
  return `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`;
}

export function redditShareUrl(url: string, title: string): string {
  return `https://www.reddit.com/submit?url=${encodeURIComponent(url)}&title=${encodeURIComponent(title)}`;
}

export function whatsappShareUrl(url: string, text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`;
}

export function facebookShareUrl(url: string): string {
  return `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`;
}

export function pinterestShareUrl(url: string, media: string, description: string): string {
  return `https://pinterest.com/pin/create/button/?url=${encodeURIComponent(url)}&media=${encodeURIComponent(media)}&description=${encodeURIComponent(description)}`;
}

export async function copyLink(url: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(url);
    return true;
  } catch {
    // Clipboard API unavailable (permissions / insecure context) — caller
    // falls back to a prompt or toast.
    return false;
  }
}

export function canNativeShare(): boolean {
  return typeof navigator !== "undefined" && typeof navigator.share === "function";
}

export async function nativeShare(data: {
  title: string;
  text: string;
  url: string;
}): Promise<boolean> {
  if (!canNativeShare()) return false;
  try {
    await navigator.share(data);
    return true;
  } catch (err) {
    // AbortError = user dismissed — not a failure worth surfacing.
    if ((err as Error)?.name === "AbortError") return true;
    return false;
  }
}

export function openShareTarget(href: string): void {
  window.open(href, "_blank", "noopener,noreferrer,width=640,height=640");
}
