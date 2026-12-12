import { createFileRoute, Link, notFound, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { fetchNotionPosters } from "@/lib/notion";
import { loadPosterRoute, posterHeadMeta } from "@/lib/seo";
import { filmGroupForPoster } from "@/lib/films";
import { posterPageEntities, withJsonLd } from "@/lib/structured-data";
import { type Poster } from "@/lib/posters";
import { Lightbox } from "@/components/Lightbox";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { PosterArticle } from "../-components/poster-article";

export const Route = createFileRoute("/poster/$id")({
  loader: async ({ params }) => {
    // Catalogue load failures (Firebase/network) reject here and surface via
    // the error boundary — they must never be mistaken for a missing poster.
    const resolution = await loadPosterRoute(fetchNotionPosters, params.id);
    if (resolution.status === "not-found") {
      throw notFound();
    }
    return resolution;
  },
  head: ({ loaderData }) => {
    const poster = loaderData?.poster ?? null;
    if (!poster) return posterHeadMeta(null);
    const film = loaderData ? filmGroupForPoster(loaderData.posters, poster.id) : null;
    return withJsonLd(
      posterHeadMeta(poster),
      posterPageEntities(poster, film ? { slug: film.slug, title: poster.title } : null),
    );
  },
  notFoundComponent: PosterNotFound,
  component: PosterDetailPage,
});

function PosterNotFound() {
  return (
    <div
      className="min-h-screen flex flex-col min-w-0 max-w-full overflow-x-clip"
      style={{ backgroundColor: "#000000", color: "#F5F5F5" }}
    >
      <Header showSearch={false} />
      <main className="flex-grow flex items-center justify-center px-6 py-16">
        <div className="text-center">
          <h1 className="text-2xl font-semibold font-heading">Poster not found</h1>
          <p className="mt-2 text-sm text-white/60">
            That poster isn’t in the archive.
          </p>
          <Link
            to="/"
            preload="intent"
            className="mt-6 inline-flex min-h-11 items-center justify-center whitespace-nowrap rounded-full bg-[#FF6B6B] px-5 text-sm font-semibold text-[#121212] transition hover:bg-[#FF8585]"
          >
            Back to gallery
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}

function PosterDetailPage() {
  const { poster, posters } = Route.useLoaderData();
  const navigate = useNavigate();
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setHydrated(true);
  }, []);

  const handleClose = () => {
    navigate({ to: "/" });
  };

  const handleNavigate = (nextPoster: Poster) => {
    navigate({ to: "/poster/$id", params: { id: nextPoster.id } });
  };

  return (
    <div
      className="min-h-screen flex flex-col max-md:h-[100dvh] max-md:min-h-0 max-md:overflow-hidden"
      style={{ backgroundColor: "#000000", color: "#F5F5F5" }}
    >
      {/* Keep the SSR article in the initial HTML for crawlers and no-JS
          visitors; once hydrated with the interactive Lightbox, hide it so
          closing the Lightbox never flashes the article underneath. */}
      <div className={hydrated ? "sr-only" : "flex flex-col flex-grow"}>
        <Header showSearch={false} />
        <main className="flex-grow flex items-start justify-center">
          <PosterArticle poster={poster} posters={posters} />
        </main>
        <Footer />
      </div>
      <Lightbox
        poster={poster}
        posters={posters}
        onNavigate={handleNavigate}
        onClose={handleClose}
      />
    </div>
  );
}
