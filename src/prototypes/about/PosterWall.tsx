import { Link } from "@tanstack/react-router";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { PosterImage } from "@/components/PosterImage";
import { exploreTiles, finePrint, focusRing, socials, type AboutVariantProps } from "./shared";

/** Poster Wall — imagery axis: the archive leads, text sits around it. */
export function PosterWallAbout({ posters, stats }: AboutVariantProps) {
  const strip = posters.slice(0, 5);
  return (
    <main className="flex-grow pb-16">
      {/* Poster mosaic hero */}
      <section aria-label="From the archive" className="page-shell pt-8 sm:pt-10">
        <div className="group/mosaic grid grid-cols-5 gap-2 sm:gap-3">
          {strip.map((poster, i) => (
            <Link
              key={poster.id}
              to="/poster/$id"
              params={{ id: poster.id }}
              preload="intent"
              aria-label={`${poster.title} (${poster.year}) by ${poster.artist}`}
              className={`block aspect-[2/3] animate-in fade-in duration-500 ease-[var(--ease-out)] overflow-hidden rounded-lg transition-all duration-300 ease-[var(--ease-out)] hoverable:group-hover/mosaic:opacity-45 hoverable:hover:!opacity-100 hoverable:hover:-translate-y-1.5 hoverable:hover:shadow-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B6B] ${
                i % 2 === 1 ? "translate-y-3 sm:translate-y-5" : ""
              }`}
              style={
                {
                  animationDelay: `${i * 70}ms`,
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

        <div className="mt-8 flex flex-wrap items-end justify-between gap-4 sm:mt-12">
          <div>
            <h1 className="max-w-2xl font-heading text-3xl font-semibold leading-tight sm:text-4xl">
              Alternative movie posters, by independent artists.
            </h1>
            <p className="mt-3 max-w-md text-[15px] leading-relaxed text-white/65">
              CinePrint is a gallery of alternative posters for film and television.
            </p>
          </div>
          {stats.length > 0 && (
            <ul aria-label="Archive statistics" className="flex gap-6 text-sm">
              {stats.map((cell) => (
                <li key={cell.label} className="text-right">
                  <span className="block font-heading text-xl font-semibold tabular-nums">
                    {cell.value}
                  </span>
                  <span className="text-xs text-white/50">{cell.label}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* Explore tiles */}
      <nav aria-label="Explore CinePrint" className="page-shell mt-14">
        <div className="mb-4 flex items-baseline justify-between gap-4">
          <h2 className="font-heading text-lg font-semibold">Explore</h2>
          <Link
            to="/"
            preload="intent"
            className={`group inline-flex min-h-11 items-center gap-1.5 text-sm text-white/55 transition-colors duration-150 ease-[var(--ease-out)] hoverable:hover:text-[#FF6B6B] ${focusRing}`}
          >
            Browse all
            <ArrowRight
              size={14}
              className="transition-transform duration-200 ease-[var(--ease-out)] group-hover:translate-x-0.5"
            />
          </Link>
        </div>
        <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {exploreTiles.map(({ to, label, description }, i) => (
            <li key={label}>
              <Link
                to={to}
                preload="intent"
                className={`group flex h-full min-h-28 flex-col justify-between rounded-xl border border-white/12 bg-white/[0.03] p-4 transition-all duration-200 ease-[var(--ease-out)] hoverable:hover:-translate-y-0.5 hoverable:hover:border-[#FF6B6B]/50 hoverable:hover:bg-white/[0.06] sm:p-5 ${focusRing}`}
                style={
                  {
                    animationDelay: `${300 + i * 60}ms`,
                    animationFillMode: "backwards",
                  } as React.CSSProperties
                }
              >
                <span className="animate-in fade-in duration-500 ease-[var(--ease-out)]">
                  <span className="flex items-start justify-between gap-2">
                    <span className="font-heading text-base font-semibold sm:text-lg">{label}</span>
                    <ArrowUpRight
                      size={17}
                      className="mt-0.5 shrink-0 text-white/35 transition-all duration-200 ease-[var(--ease-out)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#FF6B6B]"
                    />
                  </span>
                  <span className="mt-1.5 block text-sm leading-relaxed text-white/55">
                    {description}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {/* Maker strip */}
      <section className="page-shell mt-14">
        <div className="flex flex-wrap items-center justify-between gap-x-10 gap-y-6 rounded-2xl border border-white/12 bg-[#111111] p-6 sm:p-8">
          <div>
            <h2 className="font-heading text-xl font-semibold">Prathamesh</h2>
            <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-white/65">
              Design engineer. I made CinePrint to collect alternative posters.
            </p>
            <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm">
              {socials.map(({ label, href, external }) => (
                <li key={label}>
                  <a
                    href={href}
                    {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                    className={`text-white/70 underline underline-offset-4 transition-colors duration-150 hover:text-[#FF6B6B] ${focusRing}`}
                  >
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <div className="flex flex-col items-start gap-2 sm:items-end sm:text-right">
            <h3 className="text-sm font-semibold">Suggestions</h3>
            <p className="text-sm text-white/60">Feature ideas, bugs, or a poster to add.</p>
            <Link
              to="/submit"
              preload="intent"
              className={`mt-2 inline-flex min-h-11 items-center rounded-full bg-[#FF6B6B] px-6 text-sm font-semibold text-[#121212] transition-all duration-150 ease-[var(--ease-out)] hoverable:hover:bg-[#FF8585] active:scale-[0.97] ${focusRing}`}
            >
              Submit a poster
            </Link>
          </div>
        </div>
        <p className="mx-auto mt-8 max-w-2xl text-center text-[11px] leading-relaxed text-white/40 sm:text-xs">
          {finePrint}
        </p>
      </section>
    </main>
  );
}
