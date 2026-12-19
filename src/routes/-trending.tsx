/*
 * Temporarily disabled — there isn't enough pin/collection data yet to rank
 * posters as "trending". The navigation now points to /latest
 * (see src/routes/latest.tsx).
 *
 * To restore: remove the /trending redirect route in src/routes/trending.tsx,
 * rename this file to trending.tsx, remove the comment wrapper, restore the
 * nav links in src/components/Header.tsx, re-add "/trending" to STATIC_PATHS
 * in src/lib/sitemap.ts, and uncomment buildTrendingShareUrl in
 * src/lib/share.ts.
 *
 * Original implementation:
 *
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Flame, ArrowLeft, Share2 } from "lucide-react";
import { useOptionalPosterLightbox } from "@/lib/poster-lightbox";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { PosterImage } from "@/components/PosterImage";
import { fetchNotionPosters } from "@/lib/notion";
import { listPublicCollections } from "@/lib/collections";
import { getPosterLikeCounts } from "@/lib/user-likes";
import { scoreTrending } from "@/lib/trending";
import { pageHead, SITE_ORIGIN } from "@/lib/seo";
import { breadcrumbEntity, webpageEntity, withJsonLd } from "@/lib/structured-data";
import { buildTrendingShareUrl, copyLink, nativeShare } from "@/lib/share";
import { toast } from "sonner";

export const Route = createFileRoute("/trending")({
  loader: async () => {
    const posters = await fetchNotionPosters();
    let likeCounts: Record<string, number> = {};
    const collectionFreq: Record<string, number> = {};
    let publicCollectionCount = 0;
    try {
      const [likesRes, publicRes] = await Promise.all([
        getPosterLikeCounts({ data: { posterIds: posters.map((p) => p.id) } }).catch(() => null),
        listPublicCollections({ data: { limit: 100 } }).catch(() => null),
      ]);
      if (likesRes?.ok) likeCounts = likesRes.data;
      if (publicRes?.ok) {
        publicCollectionCount = publicRes.data.length;
        for (const col of publicRes.data) {
          for (const pid of col.posterIds) {
            collectionFreq[pid] = (collectionFreq[pid] ?? 0) + 1;
          }
        }
      }
    } catch {
      // Trending degrades to empty-state rather than failing the page.
    }
    return { posters, likeCounts, collectionFreq, publicCollectionCount };
  },
  head: () =>
    withJsonLd(
      pageHead({
        path: "/trending",
        title: "Trending Posters — CinePrint",
        description:
          "The most pinned and most collected alternative movie posters on CinePrint right now.",
        image: `${SITE_ORIGIN}/og-image.png`,
      }),
      [
        webpageEntity(
          "/trending",
          "Trending Posters — CinePrint",
          "The most pinned and most collected alternative movie posters on CinePrint right now.",
        ),
        breadcrumbEntity([
          { name: "Home", url: SITE_ORIGIN },
          { name: "Trending", url: `${SITE_ORIGIN}/trending` },
        ]),
      ],
    ),
  component: TrendingPage,
});

function TrendingPage() {
  const { posters, likeCounts, collectionFreq } = Route.useLoaderData();
  const navigate = useNavigate();
  const lightbox = useOptionalPosterLightbox();
  const scores = scoreTrending(likeCounts, collectionFreq);
  const posterMap = new Map(posters.map((p) => [p.id, p]));
  const ranked = scores
    .map((s) => ({ ...s, poster: posterMap.get(s.posterId) }))
    .filter((r) => r.poster)
    .slice(0, 24);
  const rankedPosters = ranked.map((r) => r.poster!);

  const handleShare = async () => {
    const url = buildTrendingShareUrl();
    const ok = await nativeShare({
      title: "Trending — CinePrint",
      text: "Trending alternative movie posters on CinePrint",
      url,
    });
    if (!ok) {
      const copied = await copyLink(url);
      toast.success(copied ? "Link copied!" : "Could not copy link");
    }
  };

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{ backgroundColor: "#000000", color: "#F5F5F5" }}
    >
      <Header showSearch={false} />
      <main className="page-shell w-full max-w-6xl flex-grow py-10">
        <Link
          to="/"
          className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 text-sm text-white/80 transition hover:border-white/25 hover:text-[#FF6B6B]"
        >
          <ArrowLeft size={12} />
          Gallery
        </Link>

        <div className="mt-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-semibold font-heading sm:text-4xl">Trending now</h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-white/65">
              Ordered by pins and public collections.
            </p>
          </div>
          <button
            onClick={handleShare}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#FF6B6B] px-5 text-sm font-semibold text-[#121212] transition hover:bg-[#FF8585] active:scale-95"
          >
            <Share2 size={15} />
            Share trending
          </button>
        </div>

        {ranked.length === 0 ? (
          <div className="mt-12 flex min-h-[30vh] flex-col items-center justify-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-10 text-center">
            <Flame size={28} className="text-[#FF6B6B]" />
            <h2 className="text-lg font-semibold">No posters have been pinned yet.</h2>
            <Link
              to="/"
              className="mt-2 inline-flex min-h-11 items-center justify-center rounded-full bg-[#FF6B6B] px-5 text-sm font-semibold text-[#121212] transition hover:bg-[#FF8585]"
            >
              Browse the gallery
            </Link>
          </div>
        ) : (
          <ol className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {ranked.map(({ poster, likeCount, collectionCount }, i) => (
              <li key={poster!.id}>
                <button
                  data-poster-source-id={poster!.id}
                  onClick={(e) => {
                    if (lightbox) {
                      const artwork = e.currentTarget.querySelector("img") ?? e.currentTarget;
                      lightbox.openPoster(poster!, rankedPosters, {
                        sourceRect: artwork.getBoundingClientRect(),
                      });
                    } else {
                      navigate({ to: "/poster/$id", params: { id: poster!.id } });
                    }
                  }}
                  className="group relative block w-full text-left"
                >
                  <div className="relative">
                    <div className="relative w-full overflow-hidden rounded-lg bg-[#1E1E1E]" style={{ aspectRatio: "2 / 3" }}>
                      <PosterImage
                        poster={poster!}
                        purpose="gallery"
                        alt={`${poster!.title} (${poster!.year}) by ${poster!.artist}`}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <span
                      className={`absolute left-2 top-2 inline-flex min-w-9 items-center justify-center rounded-full px-2.5 py-1 font-mono text-xs font-bold ${
                        i < 3 ? "bg-[#FF6B6B] text-[#121212]" : "bg-black/70 text-white"
                      }`}
                    >
                      #{i + 1}
                    </span>
                  </div>
                  <div className="pt-3">
                    <p className="truncate text-sm font-semibold">{poster!.title}</p>
                    <p className="truncate text-xs text-white/55">by {poster!.artist}</p>
                    <p className="mt-1.5 text-xs text-white/45">
                      {likeCount} pins · {collectionCount} collections
                    </p>
                  </div>
                </button>
              </li>
            ))}
          </ol>
        )}
      </main>
      <Footer />
    </div>
  );
}
 */
