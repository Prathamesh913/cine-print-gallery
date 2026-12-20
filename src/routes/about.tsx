import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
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

const socials = [
  { label: "GitHub", href: "https://github.com/Prathamesh913", external: true },
  { label: "X", href: "https://x.com/Prathamesh913", external: true },
  { label: "Email", href: "mailto:prathameshjadhav913@gmail.com", external: false },
  { label: "Portfolio", href: "https://prathameshdesigns.framer.website/", external: true },
] as const;

const rise = (delay: number) =>
  ({
    animationDelay: `${delay}ms`,
    animationFillMode: "backwards",
  }) as React.CSSProperties;

const enter =
  "animate-in fade-in slide-in-from-bottom-2 duration-500 ease-[var(--ease-out)] motion-reduce:animate-none";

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
  const statCells: { value: number; label: string }[] = [];
  statCells.push({ value: posters.length, label: "Posters" });
  if (uniqueArtistCount > 0) {
    statCells.push({ value: uniqueArtistCount, label: "Artists" });
  }
  if (distinctStyleCount > 1) {
    statCells.push({ value: distinctStyleCount, label: "Styles" });
  }

  const stripPosters = posters.slice(0, 5);

  return (
    <div
      className="flex min-h-screen flex-col"
      style={{ backgroundColor: "#000000", color: "#F5F5F5" }}
    >
      <Header showSearch={false} />
      <main className="flex-grow pb-16">
        <section className="page-shell pt-12 sm:pt-16">
          <p
            className={`${enter} font-mono text-xs uppercase tracking-[0.2em] text-[#FF6B6B]`}
            style={rise(0)}
          >
            About CinePrint
          </p>
          <h1 className="mt-4 max-w-5xl font-heading text-5xl font-semibold leading-[1.02] tracking-tight sm:text-6xl lg:text-7xl">
            <span
              className="animate-in fade-in slide-in-from-bottom-3 block duration-500 ease-[var(--ease-out)] motion-reduce:animate-none"
              style={rise(80)}
            >
              Alternative movie posters,
            </span>
            <span
              className="animate-in fade-in slide-in-from-bottom-3 block duration-500 ease-[var(--ease-out)] motion-reduce:animate-none"
              style={rise(180)}
            >
              by independent artists.
            </span>
          </h1>
          <p
            className={`${enter} mt-6 max-w-xl text-base leading-relaxed text-white/65`}
            style={rise(280)}
          >
            CinePrint is a gallery of alternative posters for film and television.
          </p>
        </section>

        {stripPosters.length >= 5 && (
          <section aria-label="From the archive" className="page-shell mt-10 sm:mt-12">
            <div className="group/mosaic grid grid-cols-5 gap-2 sm:gap-3">
              {stripPosters.map((poster, i) => (
                <Link
                  key={poster.id}
                  to="/poster/$id"
                  params={{ id: poster.id }}
                  preload="intent"
                  aria-label={`${poster.title} (${poster.year}) by ${poster.artist}`}
                  className={`block aspect-[2/3] animate-in fade-in overflow-hidden rounded-lg duration-500 ease-[var(--ease-out)] transition-all duration-300 hoverable:group-hover/mosaic:opacity-45 hoverable:hover:!opacity-100 hoverable:hover:-translate-y-1.5 hoverable:hover:shadow-2xl motion-reduce:animate-none motion-reduce:transition-none motion-reduce:hover:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B6B] ${
                    i % 2 === 1 ? "translate-y-3 sm:translate-y-5" : ""
                  }`}
                  style={
                    {
                      animationDelay: `${300 + i * 70}ms`,
                      animationFillMode: "backwards",
                    } as React.CSSProperties
                  }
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
              ))}
            </div>
          </section>
        )}

        <section className="page-shell mt-14 sm:mt-16">
          <div className="grid gap-6 lg:grid-cols-[minmax(13rem,18rem)_minmax(0,1fr)]">
            {statCells.length > 0 && (
              <aside
                aria-label="Archive statistics"
                className={`${enter} overflow-hidden rounded-xl border border-white/15`}
                style={rise(450)}
              >
                <h2 className="border-b border-white/15 bg-white/[0.04] px-5 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-white/60">
                  The archive
                </h2>
                <dl className="divide-y divide-white/10">
                  {statCells.map((cell) => (
                    <div key={cell.label} className="px-5 py-5">
                      <dt className="text-xs font-medium uppercase tracking-[0.14em] text-white/55">
                        {cell.label}
                      </dt>
                      <dd className="mt-1 font-heading text-4xl font-semibold tabular-nums leading-none">
                        {cell.value}
                      </dd>
                    </div>
                  ))}
                </dl>
                <div className="border-t border-white/10 px-5 py-4">
                  <Link
                    to="/"
                    preload="intent"
                    className={`group inline-flex min-h-11 items-center gap-2 text-sm font-medium text-white/65 transition-colors duration-150 ease-[var(--ease-out)] hoverable:hover:text-[#FF8585] ${focusRing}`}
                  >
                    Browse the full wall
                    <ArrowUpRight
                      size={15}
                      className="transition-all duration-200 ease-[var(--ease-out)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#FF6B6B] motion-reduce:transition-none"
                    />
                  </Link>
                </div>
              </aside>
            )}

            <nav
              aria-label="Explore CinePrint"
              className={`${enter} overflow-hidden rounded-xl border border-white/15`}
              style={rise(550)}
            >
              <h2 className="border-b border-white/15 bg-white/[0.04] px-5 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-white/60">
                Explore
              </h2>
              <ul className="divide-y divide-white/10">
                {exploreTiles.map(({ to, label, description }) => (
                  <li key={label}>
                    <Link
                      to={to}
                      preload="intent"
                      className={`group flex min-h-[4.25rem] items-center justify-between gap-6 px-5 py-4 transition-colors duration-150 ease-[var(--ease-out)] hoverable:hover:bg-white/[0.04] ${focusRing}`}
                    >
                      <span className="min-w-0">
                        <span className="block text-lg font-medium transition-colors duration-150 group-hover:text-[#FF8585]">
                          {label}
                        </span>
                        <span className="mt-0.5 block text-sm text-white/50">{description}</span>
                      </span>
                      <ArrowUpRight
                        size={18}
                        className="shrink-0 text-white/35 transition-all duration-200 ease-[var(--ease-out)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#FF6B6B] motion-reduce:transition-none"
                      />
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>

          <div
            className={`${enter} mt-6 flex flex-wrap items-center gap-x-10 gap-y-5 rounded-xl border border-white/15 px-5 py-5 sm:px-6`}
            style={rise(650)}
          >
            <div className="min-w-0">
              <h2 className="font-heading text-lg font-medium">
                Prathamesh{" "}
                <span className="ml-1 text-sm font-normal text-white/55">
                  Design engineer. I made CinePrint to collect alternative posters.
                </span>
              </h2>
              <ul className="mt-2.5 flex flex-wrap gap-x-5 gap-y-1.5 text-sm">
                {socials.map(({ label, href, external }) => (
                  <li key={label}>
                    <a
                      href={href}
                      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                      className={`text-white/70 underline decoration-white/25 underline-offset-4 transition-colors duration-150 hover:text-[#FF6B6B] hover:decoration-[#FF6B6B] ${focusRing}`}
                    >
                      {label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
            <div className="ml-auto flex items-center gap-4">
              <p className="hidden text-sm text-white/55 lg:inline">
                Feature ideas, bugs, or a poster to add.
              </p>
              <Link
                to="/submit"
                preload="intent"
                className={`inline-flex min-h-11 shrink-0 items-center rounded-full bg-[#FF6B6B] px-5 text-sm font-semibold text-[#121212] transition-all duration-150 ease-[var(--ease-out)] hoverable:hover:bg-[#FF8585] active:scale-[0.97] ${focusRing}`}
              >
                Submit a poster
              </Link>
            </div>
          </div>

          <p className="mt-10 max-w-2xl text-[11px] leading-relaxed text-white/40 sm:text-xs">
            CinePrint is a non-commercial fan project. All poster art belongs to the respective
            artists/studios. If you are an artist and want your work removed, please contact me and
            it will be taken down immediately.
          </p>
        </section>
      </main>
      <Footer />
    </div>
  );
}
