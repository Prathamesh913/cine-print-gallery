import { Link } from "@tanstack/react-router";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { HeroTop } from "./HeroTop";
import {
  exploreTiles,
  finePrint,
  focusRing,
  rise,
  socials,
  type AboutVariantProps,
} from "./shared";

/**
 * Accent — rest axis: inversion. Everything below the mosaic lives inside
 * one coral band: dark type on the site accent, stats and explore in-band.
 */
export function AccentAbout({ posters, stats }: AboutVariantProps) {
  return (
    <main className="flex-grow pb-16">
      <HeroTop posters={posters} />

      <section className="page-shell mt-14 sm:mt-16">
        <div
          className="animate-in fade-in slide-in-from-bottom-2 rounded-3xl bg-[#FF6B6B] px-5 py-8 text-[#121212] duration-500 ease-[var(--ease-out)] sm:px-8 sm:py-10"
          style={rise(450)}
        >
          <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-black/60">
                The archive
              </h2>
              {stats.length > 0 && (
                <ul
                  aria-label="Archive statistics"
                  className="mt-3 flex flex-wrap gap-x-10 gap-y-4"
                >
                  {stats.map((cell) => (
                    <li key={cell.label}>
                      <span className="block font-heading text-4xl font-semibold leading-none tabular-nums sm:text-5xl">
                        {cell.value}
                      </span>
                      <span className="mt-1.5 block text-xs font-medium uppercase tracking-[0.14em] text-black/60">
                        {cell.label}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <Link
              to="/"
              preload="intent"
              className={`group inline-flex min-h-11 items-center gap-1.5 rounded-full bg-[#121212] px-5 text-sm font-semibold text-white transition-all duration-150 ease-[var(--ease-out)] hoverable:hover:bg-black/85 active:scale-[0.97] ${focusRing}`}
            >
              Browse the wall
              <ArrowRight
                size={15}
                className="transition-transform duration-200 ease-[var(--ease-out)] group-hover:translate-x-0.5"
              />
            </Link>
          </div>

          <nav aria-label="Explore CinePrint" className="mt-10 border-t border-black/20 pt-6">
            <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-black/60">
              Explore
            </h2>
            <ul className="mt-4 grid gap-x-8 gap-y-4 sm:grid-cols-2">
              {exploreTiles.map(({ to, label, description }) => (
                <li key={label}>
                  <Link
                    to={to}
                    preload="intent"
                    className={`group flex min-h-11 items-start justify-between gap-3 py-1 ${focusRing}`}
                  >
                    <span>
                      <span className="block font-heading text-xl font-semibold transition-transform duration-200 ease-[var(--ease-out)] group-hover:translate-x-0.5">
                        {label}
                      </span>
                      <span className="mt-0.5 block text-sm text-black/60">{description}</span>
                    </span>
                    <ArrowUpRight
                      size={19}
                      className="mt-1 shrink-0 text-black/40 transition-all duration-200 ease-[var(--ease-out)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-black"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="mt-10 flex flex-wrap items-center justify-between gap-x-10 gap-y-5 border-t border-black/20 pt-6">
            <div>
              <h2 className="font-heading text-xl font-semibold">Prathamesh</h2>
              <p className="mt-1 max-w-sm text-sm leading-relaxed text-black/70">
                Design engineer. I made CinePrint to collect alternative posters.
              </p>
              <ul className="mt-3.5 flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium">
                {socials.map(({ label, href, external }) => (
                  <li key={label}>
                    <a
                      href={href}
                      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                      className={`text-black/75 underline decoration-black/40 underline-offset-4 transition-colors duration-150 hover:text-black hover:decoration-black ${focusRing}`}
                    >
                      {label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
            <div className="flex flex-col items-start gap-2 sm:items-end sm:text-right">
              <h3 className="text-sm font-semibold">Suggestions</h3>
              <p className="text-sm text-black/65">Feature ideas, bugs, or a poster to add.</p>
              <Link
                to="/submit"
                preload="intent"
                className={`mt-1.5 inline-flex min-h-11 items-center rounded-full bg-[#121212] px-6 text-sm font-semibold text-white transition-all duration-150 ease-[var(--ease-out)] hoverable:hover:bg-black/85 active:scale-[0.97] ${focusRing}`}
              >
                Submit a poster
              </Link>
            </div>
          </div>

          <p className="mt-8 border-t border-black/20 pt-4 text-[11px] leading-relaxed text-black/55 sm:text-xs">
            {finePrint}
          </p>
        </div>
      </section>
    </main>
  );
}
