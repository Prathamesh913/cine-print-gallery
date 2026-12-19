import { Link } from "@tanstack/react-router";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { HeroTop } from "./HeroTop";
import { exploreTiles, finePrint, focusRing, rise, socials, type AboutVariantProps } from "./shared";

/**
 * Index — rest axis: compression. Everything below the mosaic collapses into
 * ruled index rows and one divided cell grid; no cards, no big numerals.
 */
export function IndexAbout({ posters, stats }: AboutVariantProps) {
  return (
    <main className="flex-grow pb-16">
      <HeroTop posters={posters} />

      {/* Caption bar: stats + browse, on one ruled line */}
      <section
        aria-label="Archive statistics"
        className="animate-in fade-in slide-in-from-bottom-2 mt-14 duration-500 ease-[var(--ease-out)] sm:mt-16"
        style={rise(450)}
      >
        <div className="page-shell">
          <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3 border-y border-white/15 py-4">
            {stats.length > 0 && (
              <p className="text-sm text-white/60">
                {stats.map((cell, i) => (
                  <span key={cell.label}>
                    {i > 0 && <span className="mx-2.5 text-white/30">·</span>}
                    <span className="font-semibold tabular-nums text-white">{cell.value}</span>{" "}
                    {cell.label}
                  </span>
                ))}
              </p>
            )}
            <Link
              to="/"
              preload="intent"
              className={`group inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-white/70 transition-colors duration-150 ease-[var(--ease-out)] hoverable:hover:text-[#FF6B6B] ${focusRing}`}
            >
              Browse the archive
              <ArrowRight
                size={15}
                className="transition-transform duration-200 ease-[var(--ease-out)] group-hover:translate-x-0.5"
              />
            </Link>
          </div>
        </div>
      </section>

      {/* Explore as a divided index grid */}
      <nav
        aria-label="Explore CinePrint"
        className="animate-in fade-in slide-in-from-bottom-2 mt-10 duration-500 ease-[var(--ease-out)]"
        style={rise(550)}
      >
        <div className="page-shell">
          <ul className="grid grid-cols-2 border border-white/12 lg:grid-cols-4">
            {exploreTiles.map(({ to, label, description }, i) => (
              <li
                key={label}
                className={
                  i > 0 ? "border-l border-white/12 max-lg:[&:nth-child(3)]:border-l-0" : undefined
                }
              >
                <Link
                  to={to}
                  preload="intent"
                  className={`group flex h-full min-h-24 flex-col justify-between p-4 transition-colors duration-150 ease-[var(--ease-out)] hoverable:hover:bg-white/[0.04] sm:p-5 ${focusRing} ${
                    i >= 2 ? "max-lg:border-t max-lg:border-white/12" : ""
                  }`}
                >
                  <span className="flex items-start justify-between gap-2">
                    <span className="text-[15px] font-medium transition-colors duration-150 group-hover:text-[#FF8585]">
                      {label}
                    </span>
                    <ArrowUpRight
                      size={15}
                      className="mt-0.5 shrink-0 text-white/35 transition-all duration-200 ease-[var(--ease-out)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#FF6B6B]"
                    />
                  </span>
                  <span className="mt-6 block text-[13px] leading-relaxed text-white/50">
                    {description}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </nav>

      {/* Maker as a single index line */}
      <section
        className="animate-in fade-in slide-in-from-bottom-2 mt-10 duration-500 ease-[var(--ease-out)]"
        style={rise(650)}
      >
        <div className="page-shell">
          <div className="flex flex-wrap items-center gap-x-8 gap-y-4 border-y border-white/15 py-5">
            <p className="text-[15px] text-white/70">
              <span className="font-semibold text-white">Prathamesh</span>
              <span className="mx-2.5 text-white/30">·</span>
              Design engineer. I made CinePrint to collect alternative posters.
            </p>
            <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
              {socials.map(({ label, href, external }) => (
                <li key={label}>
                  <a
                    href={href}
                    {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                    className={`text-white/65 underline decoration-white/25 underline-offset-4 transition-colors duration-150 hover:text-[#FF6B6B] hover:decoration-[#FF6B6B] ${focusRing}`}
                  >
                    {label}
                  </a>
                </li>
              ))}
            </ul>
            <p className="ml-auto flex items-center gap-4">
              <span className="hidden text-sm text-white/55 md:inline">
                Feature ideas, bugs, or a poster to add.
              </span>
              <Link
                to="/submit"
                preload="intent"
                className={`inline-flex min-h-11 shrink-0 items-center rounded-full bg-[#FF6B6B] px-5 text-sm font-semibold text-[#121212] transition-all duration-150 ease-[var(--ease-out)] hoverable:hover:bg-[#FF8585] active:scale-[0.97] ${focusRing}`}
              >
                Submit a poster
              </Link>
            </p>
          </div>
          <p className="mt-8 max-w-2xl text-[11px] leading-relaxed text-white/40 sm:text-xs">
            {finePrint}
          </p>
        </div>
      </section>
    </main>
  );
}
