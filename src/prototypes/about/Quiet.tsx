import { Link } from "@tanstack/react-router";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { PosterImage } from "@/components/PosterImage";
import { exploreTiles, finePrint, focusRing, socials, type AboutVariantProps } from "./shared";

const rise = (delay: number) =>
  ({
    animationDelay: `${delay}ms`,
    animationFillMode: "backwards",
  }) as React.CSSProperties;

/** Quiet — restraint axis: one narrow column, hairlines over boxes, calm entrances. */
export function QuietAbout({ posters, stats }: AboutVariantProps) {
  const strip = posters.slice(0, 5);
  return (
    <main className="page-shell flex-grow pb-16 pt-14 sm:pt-20">
      <div className="mx-auto max-w-2xl">
        <section
          className="animate-in fade-in slide-in-from-bottom-2 duration-500 ease-[var(--ease-out)]"
          style={rise(0)}
        >
          <h1 className="font-heading text-3xl font-medium leading-[1.15] tracking-tight sm:text-4xl">
            Alternative movie posters,
            <br />
            by independent artists.
          </h1>
          <p className="mt-5 max-w-md text-[15px] leading-relaxed text-white/65">
            CinePrint is a gallery of alternative posters for film and television — collected one
            artist at a time.
          </p>
        </section>

        {stats.length > 0 && (
          <section
            aria-label="Archive statistics"
            className="animate-in fade-in slide-in-from-bottom-2 mt-12 border-y border-white/10 py-5 duration-500 ease-[var(--ease-out)]"
            style={rise(120)}
          >
            <dl className="flex items-baseline gap-10 sm:gap-14">
              {stats.map((cell) => (
                <div key={cell.label}>
                  <dt className="sr-only">{cell.label}</dt>
                  <dd className="font-heading text-2xl font-semibold tabular-nums">{cell.value}</dd>
                  <p className="mt-1 text-xs uppercase tracking-[0.14em] text-white/50">
                    {cell.label}
                  </p>
                </div>
              ))}
            </dl>
          </section>
        )}

        {strip.length >= 5 && (
          <section
            aria-label="From the archive"
            className="animate-in fade-in slide-in-from-bottom-2 mt-12 duration-500 ease-[var(--ease-out)]"
            style={rise(220)}
          >
            <div className="mb-4 flex items-baseline justify-between">
              <h2 className="text-sm font-medium text-white/80">From the archive</h2>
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
            <ul className="flex gap-3">
              {strip.map((poster) => (
                <li key={poster.id} className="min-w-0 flex-1">
                  <Link
                    to="/poster/$id"
                    params={{ id: poster.id }}
                    preload="intent"
                    aria-label={`${poster.title} (${poster.year})`}
                    className={`block aspect-[2/3] overflow-hidden rounded-md transition-transform duration-200 ease-[var(--ease-out)] hoverable:hover:-translate-y-1 ${focusRing}`}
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
          </section>
        )}

        <nav
          aria-label="Explore CinePrint"
          className="animate-in fade-in slide-in-from-bottom-2 mt-14 duration-500 ease-[var(--ease-out)]"
          style={rise(320)}
        >
          <h2 className="text-sm font-medium text-white/80">Explore</h2>
          <ul className="mt-2 divide-y divide-white/10 border-y border-white/10">
            {exploreTiles.map(({ to, label, description }) => (
              <li key={label}>
                <Link
                  to={to}
                  preload="intent"
                  className={`group flex min-h-11 items-center justify-between gap-4 py-3.5 ${focusRing}`}
                >
                  <span className="flex flex-col">
                    <span className="text-[15px] font-medium transition-colors duration-150 ease-[var(--ease-out)] group-hover:text-[#FF6B6B]">
                      {label}
                    </span>
                    <span className="text-sm text-white/50">{description}</span>
                  </span>
                  <ArrowUpRight
                    size={16}
                    className="shrink-0 text-white/35 transition-all duration-200 ease-[var(--ease-out)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#FF6B6B]"
                  />
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <section
          className="animate-in fade-in slide-in-from-bottom-2 mt-14 duration-500 ease-[var(--ease-out)]"
          style={rise(420)}
        >
          <h2 className="font-heading text-xl font-medium">Prathamesh</h2>
          <p className="mt-2.5 max-w-sm text-[15px] leading-relaxed text-white/65">
            Design engineer. I made CinePrint to collect alternative posters.
          </p>
          <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm">
            {socials.map(({ label, href, external }) => (
              <li key={label}>
                <a
                  href={href}
                  {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                  className={`text-white/70 underline decoration-white/25 underline-offset-4 transition-colors duration-150 ease-[var(--ease-out)] hover:text-[#FF6B6B] hover:decoration-[#FF6B6B] ${focusRing}`}
                >
                  {label}
                </a>
              </li>
            ))}
          </ul>

          <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-6">
            <p className="text-sm text-white/60">Feature ideas, bugs, or a poster to add.</p>
            <Link
              to="/submit"
              preload="intent"
              className={`inline-flex min-h-11 items-center rounded-full border border-white/15 bg-white/5 px-5 text-sm font-medium text-white transition-colors duration-150 ease-[var(--ease-out)] hoverable:hover:border-[#FF6B6B]/60 hoverable:hover:text-[#FF8585] active:scale-[0.98] ${focusRing}`}
            >
              Submit a poster
            </Link>
          </div>
        </section>

        <p className="mt-14 text-[11px] leading-relaxed text-white/40 sm:text-xs">{finePrint}</p>
      </div>
    </main>
  );
}
