import { createFileRoute, Link } from "@tanstack/react-router";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { fetchNotionPosters } from "@/lib/notion";
import { PosterImage } from "@/components/PosterImage";
import { pageHead, SITE_DEFAULT_IMAGE } from "@/lib/seo";

export const Route = createFileRoute("/about")({
  // Same 2-min-cached server fn every discovery route uses — powers the stat
  // row and archive filmstrip with real catalog data.
  loader: () => fetchNotionPosters(),
  head: () =>
    pageHead({
      path: "/about",
      title: "About CinePrint — Curated Alternative Film & TV Art Gallery",
      description:
        "Learn about CinePrint, a curated digital archive of custom alternative movie posters, minimalist film art, and television key designs created by independent designers.",
      image: SITE_DEFAULT_IMAGE,
    }),
  component: About,
});

const focusRing = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B6B]";

/** Cross-pathway tiles — every destination already exists in the route tree. */
const exploreTiles = [
  { to: "/", label: "Gallery", description: "Browse the full poster wall." },
  { to: "/constellation", label: "Constellation", description: "Explore the catalog by color." },
  { to: "/saved", label: "Saved", description: "Your pinned posters and collections." },
  { to: "/submit", label: "Submit", description: "Add a poster to the archive." },
] as const;

function About() {
  const loaderData = Route.useLoaderData();
  // Defensive: a failed/empty server response degrades to no data rather than a crash.
  const posters = Array.isArray(loaderData) ? loaderData : [];

  /** Unique credited artists — `artists[]` preferred, legacy flat `artist` fallback. */
  let uniqueArtistCount = 0;
  {
    const seen = new Set<string>();
    for (const poster of posters) {
      const names =
        poster.artists && poster.artists.length > 0
          ? poster.artists.map((a) => a.name)
          : [poster.artist];
      for (const rawName of names) {
        const name = (rawName ?? "").trim();
        if (!name || name.toLowerCase() === "unknown") continue;
        seen.add(name.toLowerCase());
      }
    }
    uniqueArtistCount = seen.size;
  }

  let distinctStyleCount = 0;
  {
    const seen = new Set<string>();
    for (const poster of posters) {
      const style = (poster.style ?? "").trim();
      if (!style || style.toLowerCase() === "unknown") continue;
      seen.add(style.toLowerCase());
    }
    distinctStyleCount = seen.size;
  }

  // Stat cells: skip any metric that would render as 0/dead against live data;
  // the lone exception is Posters, which always shows the actual number.
  const statCells: { value: string; label: string }[] = [];
  statCells.push({ value: String(posters.length), label: "Posters" });
  if (uniqueArtistCount > 0) {
    statCells.push({ value: String(uniqueArtistCount), label: "Artists" });
  }
  if (distinctStyleCount > 1) {
    statCells.push({ value: String(distinctStyleCount), label: "Styles" });
  }

  // Deterministic decoration: first five of catalog order, lazily loaded so the
  // strip never competes with the hero or shifts layout (fixed 2:3 boxes).
  const stripPosters = posters.slice(0, 5);

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{ backgroundColor: "#000000", color: "#F5F5F5" }}
    >
      <Header showSearch={false} />
      <main className="page-shell flex-grow pt-10 pb-12">
        {/* Hero */}
        <section>
          <h1 className="max-w-3xl font-heading text-3xl leading-tight sm:text-4xl lg:text-5xl">
            Alternative movie posters, by independent artists.
          </h1>
          <div className="mt-6 max-w-[65ch] text-sm leading-relaxed text-white/70 sm:text-base">
            <p>CinePrint is a gallery of alternative posters for film and television.</p>
          </div>
        </section>

        {/* Stat row */}
        {statCells.length > 0 && (
          <section aria-label="Archive statistics" className="mt-8">
            <div className="flex divide-x divide-white/10">
              {statCells.map((cell) => (
                <div key={cell.label} className="flex flex-col justify-center px-5 first:pl-0">
                  <p className="text-lg leading-none font-semibold tabular-nums text-[#F5F5F5]">
                    {cell.value}
                  </p>
                  <p className="mt-1.5 text-xs text-white/55">{cell.label}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Archive filmstrip — lazy discovery anchor */}
        {posters.length >= 5 && (
          <section aria-label="From the archive" className="mt-10">
            <div className="mb-3 flex items-center justify-between gap-4">
              <h2 className="font-heading text-base font-semibold text-[#F5F5F5]">From the archive</h2>
              <Link
                to="/"
                preload="intent"
                className={`inline-flex min-h-11 shrink-0 items-center text-sm text-white/55 transition-colors duration-150 ease-[var(--ease-out)] hoverable:hover:text-[#FF6B6B] ${focusRing}`}
              >
                Browse all
              </Link>
            </div>
            <div className="-mx-1 scrollbar-hide overflow-x-auto px-1">
              <ul className="flex w-max gap-3">
                {stripPosters.map((poster) => (
                  <li key={poster.id}>
                    <Link
                      to="/poster/$id"
                      params={{ id: poster.id }}
                      preload="intent"
                      aria-label={`${poster.title} (${poster.year})`}
                      className={`block aspect-[2/3] w-24 shrink-0 overflow-hidden rounded-lg border border-white/15 transition-colors duration-150 ease-[var(--ease-out)] hoverable:hover:border-white/30 sm:w-28 ${focusRing}`}
                    >
                      <PosterImage
                        poster={poster}
                        purpose="gallery"
                        loading="lazy"
                        decoding="async"
                        alt=""
                        className="h-full w-full object-cover"
                      />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )}

        {/* Explore rail */}
        <nav aria-label="Explore CinePrint" className="mt-10">
          <h2 className="mb-3 font-heading text-base font-semibold text-[#F5F5F5]">Explore</h2>
          <ul className="divide-y divide-white/10">
            {exploreTiles.map(({ to, label, description }) => (
              <li key={label}>
                <Link
                  to={to}
                  preload="intent"
                  className={`flex min-h-11 flex-col justify-center py-3 ${focusRing}`}
                >
                  <span className="text-sm font-medium">{label}</span>
                  <span className="text-sm leading-relaxed text-white/55">{description}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <section className="mt-10">
          <h2 className="font-heading text-3xl text-white">Prathamesh</h2>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-white/70">
            Design engineer. I made CinePrint to collect alternative posters.
          </p>
          <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm">
            <li>
              <a
                href="https://github.com/Prathamesh913"
                target="_blank"
                rel="noopener noreferrer"
                className={`text-white/70 underline underline-offset-4 hover:text-[#FF6B6B] ${focusRing}`}
              >
                GitHub
              </a>
            </li>
            <li>
              <a
                href="https://x.com/Prathamesh913"
                target="_blank"
                rel="noopener noreferrer"
                className={`text-white/70 underline underline-offset-4 hover:text-[#FF6B6B] ${focusRing}`}
              >
                X
              </a>
            </li>
            <li>
              <a
                href="mailto:prathameshjadhav913@gmail.com"
                className={`text-white/70 underline underline-offset-4 hover:text-[#FF6B6B] ${focusRing}`}
              >
                Email
              </a>
            </li>
            <li>
              <a
                href="https://prathameshdesigns.framer.website/"
                target="_blank"
                rel="noopener noreferrer"
                className={`text-white/70 underline underline-offset-4 hover:text-[#FF6B6B] ${focusRing}`}
              >
                Portfolio
              </a>
            </li>
          </ul>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-sm font-semibold text-white">Suggestions</h3>
              <p className="mt-1 text-sm text-white/65">Feature ideas, bugs, or a poster to add.</p>
            </div>
            <Link
              to="/submit"
              preload="intent"
              className={`inline-flex min-h-11 shrink-0 items-center text-sm font-semibold text-[#FF6B6B] hover:text-[#FF8585] ${focusRing}`}
            >
              Submit a poster
            </Link>
          </div>
        </section>

        {/* Fine print — wording preserved verbatim */}
        <div className="mt-12 border-t border-white/10 pt-4">
          <p className="text-[11px] leading-relaxed text-white/40 sm:text-xs">
            CinePrint is a non-commercial fan project. All poster art belongs to the respective
            artists/studios. If you are an artist and want your work removed, please contact me and
            it will be taken down immediately.
          </p>
        </div>
      </main>
      <Footer />
    </div>
  );
}
