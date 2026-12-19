import { Link } from "@tanstack/react-router";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { HeroTop } from "./HeroTop";
import { exploreTiles, finePrint, focusRing, rise, socials, type AboutVariantProps } from "./shared";

/**
 * Split — rest axis: asymmetry. A wide Explore column of large links on the
 * left; a narrower rail on the right carrying the stats and the maker block.
 */
export function SplitAbout({ posters, stats }: AboutVariantProps) {
  return (
    <main className="flex-grow pb-16">
      <HeroTop posters={posters} />

      <div className="page-shell mt-14 grid gap-12 sm:mt-16 lg:grid-cols-[1.6fr_1fr] lg:gap-16">
        {/* Left: Explore as large stacked links */}
        <nav
          aria-label="Explore CinePrint"
          className="animate-in fade-in slide-in-from-bottom-2 duration-500 ease-[var(--ease-out)]"
          style={rise(450)}
        >
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="text-sm font-medium uppercase tracking-[0.14em] text-white/50">
              Explore
            </h2>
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
          <ul className="mt-2 border-t border-white/15">
            {exploreTiles.map(({ to, label, description }) => (
              <li key={label} className="border-b border-white/15">
                <Link
                  to={to}
                  preload="intent"
                  className={`group flex min-h-11 items-center justify-between gap-6 py-5 ${focusRing}`}
                >
                  <span className="min-w-0">
                    <span className="block truncate font-heading text-2xl font-medium transition-all duration-200 ease-[var(--ease-out)] group-hover:translate-x-1 group-hover:text-[#FF8585] sm:text-3xl">
                      {label}
                    </span>
                    <span className="mt-1 block text-sm text-white/50">{description}</span>
                  </span>
                  <ArrowUpRight
                    size={24}
                    className="shrink-0 text-white/30 transition-all duration-200 ease-[var(--ease-out)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#FF6B6B]"
                  />
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {/* Right rail: stats, then maker */}
        <div className="flex flex-col gap-10">
          {stats.length > 0 && (
            <section
              aria-label="Archive statistics"
              className="animate-in fade-in slide-in-from-bottom-2 duration-500 ease-[var(--ease-out)]"
              style={rise(550)}
            >
              <h2 className="text-sm font-medium uppercase tracking-[0.14em] text-white/50">
                The archive
              </h2>
              <dl className="mt-4 divide-y divide-white/12 border-y border-white/12">
                {stats.map((cell) => (
                  <div key={cell.label} className="flex items-baseline justify-between py-3.5">
                    <dt className="text-sm text-white/55">{cell.label}</dt>
                    <dd className="font-heading text-2xl font-semibold tabular-nums">
                      {cell.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          )}

          <section
            className="animate-in fade-in slide-in-from-bottom-2 duration-500 ease-[var(--ease-out)]"
            style={rise(650)}
          >
            <h2 className="font-heading text-2xl font-medium">Prathamesh</h2>
            <p className="mt-2.5 text-[15px] leading-relaxed text-white/65">
              Design engineer. I made CinePrint to collect alternative posters.
            </p>
            <ul className="mt-5 flex flex-col gap-1 text-[15px]">
              {socials.map(({ label, href, external }) => (
                <li key={label}>
                  <a
                    href={href}
                    {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                    className={`group inline-flex min-h-11 items-center gap-2 text-white/75 transition-colors duration-150 hover:text-[#FF8585] ${focusRing}`}
                  >
                    <span className="w-24 shrink-0">{label}</span>
                    <ArrowUpRight
                      size={14}
                      className="text-white/30 transition-all duration-200 ease-[var(--ease-out)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#FF6B6B]"
                    />
                  </a>
                </li>
              ))}
            </ul>

            <div className="mt-8 border-t border-white/12 pt-6">
              <h3 className="text-sm font-semibold">Suggestions</h3>
              <p className="mt-1 text-sm leading-relaxed text-white/60">
                Feature ideas, bugs, or a poster to add.
              </p>
              <Link
                to="/submit"
                preload="intent"
                className={`mt-4 inline-flex min-h-11 w-full items-center justify-center rounded-full bg-[#FF6B6B] px-6 text-sm font-semibold text-[#121212] transition-all duration-150 ease-[var(--ease-out)] hoverable:hover:bg-[#FF8585] active:scale-[0.97] sm:w-auto ${focusRing}`}
              >
                Submit a poster
              </Link>
            </div>
          </section>
        </div>
      </div>

      <div className="page-shell">
        <p className="mt-14 max-w-2xl text-[11px] leading-relaxed text-white/40 sm:text-xs">
          {finePrint}
        </p>
      </div>
    </main>
  );
}
