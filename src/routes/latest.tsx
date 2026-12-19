import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Clock, ArrowLeft, Share2 } from "lucide-react";
import { useOptionalPosterLightbox } from "@/lib/poster-lightbox";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { PosterImage } from "@/components/PosterImage";
import { fetchNotionPosters } from "@/lib/notion";
import { LATEST_LIMIT, formatAddedDate, selectLatestPosters } from "@/lib/latest";
import { pageHead, SITE_ORIGIN } from "@/lib/seo";
import { breadcrumbEntity, webpageEntity, withJsonLd } from "@/lib/structured-data";
import { buildLatestShareUrl, copyLink, nativeShare } from "@/lib/share";
import { toast } from "sonner";

const DESCRIPTION = `The ${LATEST_LIMIT} most recently added alternative movie posters on CinePrint.`;

export const Route = createFileRoute("/latest")({
  loader: async () => {
    const posters = await fetchNotionPosters();
    return { posters: selectLatestPosters(posters, LATEST_LIMIT) };
  },
  head: () =>
    withJsonLd(
      pageHead({
        path: "/latest",
        title: "Latest Posters — CinePrint",
        description: DESCRIPTION,
        image: `${SITE_ORIGIN}/og-image.png`,
      }),
      [
        webpageEntity("/latest", "Latest Posters — CinePrint", DESCRIPTION),
        breadcrumbEntity([
          { name: "Home", url: SITE_ORIGIN },
          { name: "Latest", url: `${SITE_ORIGIN}/latest` },
        ]),
      ],
    ),
  component: LatestPage,
});

function LatestPage() {
  const { posters } = Route.useLoaderData();
  const navigate = useNavigate();
  const lightbox = useOptionalPosterLightbox();

  const handleShare = async () => {
    const url = buildLatestShareUrl();
    const ok = await nativeShare({
      title: "Latest — CinePrint",
      text: "Latest alternative movie posters on CinePrint",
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
            <h1 className="text-3xl font-semibold font-heading sm:text-4xl">Latest</h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-white/65">{DESCRIPTION}</p>
          </div>
          <button
            onClick={handleShare}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#FF6B6B] px-5 text-sm font-semibold text-[#121212] transition hover:bg-[#FF8585] active:scale-95"
          >
            <Share2 size={15} />
            Share latest
          </button>
        </div>

        {posters.length === 0 ? (
          <div className="mt-12 flex min-h-[30vh] flex-col items-center justify-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-10 text-center">
            <Clock size={28} className="text-[#FF6B6B]" />
            <h2 className="text-lg font-semibold">No posters have been added yet.</h2>
            <Link
              to="/"
              className="mt-2 inline-flex min-h-11 items-center justify-center rounded-full bg-[#FF6B6B] px-5 text-sm font-semibold text-[#121212] transition hover:bg-[#FF8585]"
            >
              Browse the gallery
            </Link>
          </div>
        ) : (
          <ol className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-5">
            {posters.map((poster) => {
              const added = formatAddedDate(poster.createdAt);
              return (
                <li key={poster.id}>
                  <button
                    data-poster-source-id={poster.id}
                    onClick={(e) => {
                      if (lightbox) {
                        const artwork = e.currentTarget.querySelector("img") ?? e.currentTarget;
                        lightbox.openPoster(poster, posters, {
                          sourceRect: artwork.getBoundingClientRect(),
                        });
                      } else {
                        navigate({ to: "/poster/$id", params: { id: poster.id } });
                      }
                    }}
                    className="group relative block w-full rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B6B]"
                  >
                    <div
                      className="relative w-full overflow-hidden rounded-lg bg-[#1E1E1E]"
                      style={{ aspectRatio: "2 / 3" }}
                    >
                      <PosterImage
                        poster={poster}
                        purpose="gallery"
                        alt={`${poster.title} (${poster.year}) by ${poster.artist}`}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="pt-3">
                      <p className="truncate text-sm font-semibold">{poster.title}</p>
                      <p className="truncate text-xs text-white/55">by {poster.artist}</p>
                      {added && (
                        <p className="mt-1.5 text-xs tabular-nums text-white/45">Added {added}</p>
                      )}
                    </div>
                  </button>
                </li>
              );
            })}
          </ol>
        )}
      </main>
      <Footer />
    </div>
  );
}
