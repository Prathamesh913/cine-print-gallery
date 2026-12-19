import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { PosterImage } from "@/components/PosterImage";
import {
  exploreTiles,
  finePrint,
  focusRing,
  socials,
  type AboutVariantProps,
  type StatCell,
} from "./shared";

function useCountUp(target: number, duration = 900) {
  const [value, setValue] = useState(() => {
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return target;
    }
    return 0;
  });
  useEffect(() => {
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      setValue(target);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setValue(Math.round(target * eased));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return value;
}

function StatFigure({ cell }: { cell: StatCell }) {
  const value = useCountUp(cell.value);
  return (
    <div>
      <p className="font-display text-6xl leading-none tabular-nums tracking-wide text-[#F5F5F5] sm:text-7xl">
        {value}
      </p>
      <p className="mt-2 text-xs uppercase tracking-[0.18em] text-[#FF6B6B]">{cell.label}</p>
    </div>
  );
}

const rise = (delay: number) =>
  ({
    animationDelay: `${delay}ms`,
    animationFillMode: "backwards",
  }) as React.CSSProperties;

/** Editorial — typography axis: giant type, counting numerals, numbered explore rows. */
export function EditorialAbout({ posters, stats }: AboutVariantProps) {
  const strip = posters.slice(0, 5);
  const lineRef = useRef<HTMLDivElement>(null);

  return (
    <main className="page-shell flex-grow pb-16 pt-12 sm:pt-16">
      <section>
        <p
          className="animate-in fade-in slide-in-from-bottom-2 font-mono text-xs uppercase tracking-[0.2em] text-[#FF6B6B] duration-500 ease-[var(--ease-out)]"
          style={rise(0)}
        >
          About CinePrint
        </p>
        <h1 className="mt-4 max-w-5xl font-heading text-5xl font-semibold leading-[1.02] tracking-tight sm:text-6xl lg:text-7xl">
          <span
            className="block animate-in fade-in slide-in-from-bottom-3 duration-500 ease-[var(--ease-out)]"
            style={rise(80)}
          >
            Alternative movie posters,
          </span>
          <span
            className="block animate-in fade-in slide-in-from-bottom-3 duration-500 ease-[var(--ease-out)]"
            style={rise(180)}
          >
            by independent artists.
          </span>
        </h1>
        <p
          className="animate-in fade-in slide-in-from-bottom-2 mt-6 max-w-xl text-base leading-relaxed text-white/65 duration-500 ease-[var(--ease-out)]"
          style={rise(280)}
        >
          CinePrint is a gallery of alternative posters for film and television.
        </p>
      </section>

      {stats.length > 0 && (
        <section
          aria-label="Archive statistics"
          className="animate-in fade-in slide-in-from-bottom-2 mt-14 duration-500 ease-[var(--ease-out)]"
          style={rise(200)}
        >
          <div
            ref={lineRef}
            className="flex flex-wrap gap-x-14 gap-y-8 border-t-2 border-white/80 pt-8"
          >
            {stats.map((cell) => (
              <StatFigure key={cell.label} cell={cell} />
            ))}
          </div>
        </section>
      )}

      {strip.length >= 5 && (
        <section
          aria-label="From the archive"
          className="animate-in fade-in slide-in-from-bottom-2 mt-16 duration-500 ease-[var(--ease-out)]"
          style={rise(300)}
        >
          <div className="flex items-end justify-between gap-4">
            <h2 className="font-heading text-2xl font-semibold">From the archive</h2>
            <Link
              to="/"
              preload="intent"
              className={`group inline-flex min-h-11 shrink-0 items-center gap-1.5 text-sm font-medium text-white/60 transition-colors duration-150 ease-[var(--ease-out)] hoverable:hover:text-[#FF6B6B] ${focusRing}`}
            >
              Browse all
              <ArrowRight
                size={15}
                className="transition-transform duration-200 ease-[var(--ease-out)] group-hover:translate-x-1"
              />
            </Link>
          </div>
          <div className="-mx-1 scrollbar-hide mt-5 overflow-x-auto px-1 pb-1">
            <ul className="flex w-max gap-4">
              {strip.map((poster, i) => (
                <li key={poster.id}>
                  <Link
                    to="/poster/$id"
                    params={{ id: poster.id }}
                    preload="intent"
                    aria-label={`${poster.title} (${poster.year})`}
                    className={`group block w-36 sm:w-44 ${focusRing}`}
                  >
                    <span className="block aspect-[2/3] overflow-hidden rounded-lg transition-transform duration-200 ease-[var(--ease-out)] group-hover:-translate-y-1.5">
                      <PosterImage
                        poster={poster}
                        purpose="gallery"
                        loading="lazy"
                        decoding="async"
                        alt=""
                        className="h-full w-full object-cover"
                      />
                    </span>
                    <span className="mt-2.5 block truncate text-sm font-medium text-white/85 transition-colors duration-150 group-hover:text-white">
                      {poster.title}
                    </span>
                    <span className="block text-xs text-white/45">
                      {poster.year} · {poster.artist}
                    </span>
                    <span className="sr-only">
                      Poster {i + 1} of {strip.length}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <nav
        aria-label="Explore CinePrint"
        className="animate-in fade-in slide-in-from-bottom-2 mt-16 duration-500 ease-[var(--ease-out)]"
        style={rise(400)}
      >
        <h2 className="font-heading text-2xl font-semibold">Explore</h2>
        <ul className="mt-4 border-t border-white/15">
          {exploreTiles.map(({ to, label, description }, i) => (
            <li key={label} className="border-b border-white/15">
              <Link
                to={to}
                preload="intent"
                className={`group flex min-h-11 items-center gap-5 py-4 sm:gap-8 ${focusRing}`}
              >
                <span className="w-8 shrink-0 font-mono text-sm tabular-nums text-white/40 transition-colors duration-150 group-hover:text-[#FF6B6B]">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-heading text-xl font-medium transition-all duration-200 ease-[var(--ease-out)] group-hover:translate-x-1 group-hover:text-[#FF8585] sm:text-2xl">
                    {label}
                  </span>
                  <span className="block text-sm text-white/50">{description}</span>
                </span>
                <ArrowUpRight
                  size={22}
                  className="shrink-0 text-white/35 transition-all duration-200 ease-[var(--ease-out)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#FF6B6B]"
                />
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <section
        className="animate-in fade-in slide-in-from-bottom-2 mt-16 duration-500 ease-[var(--ease-out)]"
        style={rise(500)}
      >
        <div className="grid gap-10 border-t-2 border-white/80 pt-10 sm:grid-cols-2">
          <div>
            <h2 className="font-display text-4xl tracking-wide">PRATHAMESH</h2>
            <p className="mt-3 max-w-sm text-[15px] leading-relaxed text-white/65">
              Design engineer. I made CinePrint to collect alternative posters.
            </p>
            <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm">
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
          <div className="flex flex-col items-start justify-between gap-4 sm:items-end">
            <div className="sm:text-right">
              <h3 className="font-heading text-lg font-medium">Suggestions</h3>
              <p className="mt-1 text-sm text-white/60">Feature ideas, bugs, or a poster to add.</p>
            </div>
            <Link
              to="/submit"
              preload="intent"
              className={`inline-flex min-h-11 items-center rounded-full bg-[#FF6B6B] px-6 text-sm font-semibold text-[#121212] transition-all duration-150 ease-[var(--ease-out)] hoverable:hover:bg-[#FF8585] active:scale-[0.97] ${focusRing}`}
            >
              Submit a poster
            </Link>
          </div>
        </div>
      </section>

      <p className="mt-14 max-w-2xl text-[11px] leading-relaxed text-white/40 sm:text-xs">
        {finePrint}
      </p>
    </main>
  );
}
