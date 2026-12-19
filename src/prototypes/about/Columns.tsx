import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { HeroTop } from "./HeroTop";
import { exploreTiles, finePrint, focusRing, rise, socials, type AboutVariantProps } from "./shared";

/**
 * Columns — rest axis: footer-like symmetry. Three ruled columns (archive
 * stats / explore / maker) sit side by side like a magazine colophon.
 */
export function ColumnsAbout({ posters, stats }: AboutVariantProps) {
  return (
    <main className="flex-grow pb-16">
      <HeroTop posters={posters} />

      <section className="page-shell mt-14 sm:mt-16">
        <div className="grid gap-10 border-t border-white/15 pt-10 md:grid-cols-3 md:gap-8 lg:gap-12">
          {/* Column 1: the archive, as ruled stat rows */}
          {stats.length > 0 && (
            <div
              className="animate-in fade-in slide-in-from-bottom-2 duration-500 ease-[var(--ease-out)]"
              style={rise(450)}
            >
              <h2 className="text-xs font-medium uppercase tracking-[0.18em] text-[#FF6B6B]">
                The archive
              </h2>
              <dl className="mt-5 divide-y divide-white/12">
                {stats.map((cell) => (
                  <div key={cell.label} className="flex items-baseline justify-between py-3.5">
                    <dt className="text-sm text-white/55">{cell.label}</dt>
                    <dd className="font-heading text-[28px] font-semibold leading-none tabular-nums">
                      {cell.value}
                    </dd>
                  </div>
                ))}
              </dl>
              <Link
                to="/"
                preload="intent"
                className={`mt-4 inline-flex min-h-11 items-center text-sm font-medium text-white/70 underline decoration-white/25 underline-offset-4 transition-colors duration-150 hover:text-[#FF8585] hover:decoration-[#FF6B6B] ${focusRing}`}
              >
                Browse the full wall
              </Link>
            </div>
          )}

          {/* Column 2: explore, stacked with descriptions */}
          <nav
            aria-label="Explore CinePrint"
            className="animate-in fade-in slide-in-from-bottom-2 duration-500 ease-[var(--ease-out)] md:border-l md:border-white/12 md:pl-8 lg:pl-12"
            style={rise(550)}
          >
            <h2 className="text-xs font-medium uppercase tracking-[0.18em] text-[#FF6B6B]">
              Explore
            </h2>
            <ul className="mt-5 flex flex-col gap-5">
              {exploreTiles.map(({ to, label, description }) => (
                <li key={label}>
                  <Link to={to} preload="intent" className={`group block py-0.5 ${focusRing}`}>
                    <span className="flex items-center gap-1.5 font-heading text-lg font-medium transition-colors duration-150 group-hover:text-[#FF8585]">
                      {label}
                      <ArrowUpRight
                        size={16}
                        className="text-white/30 transition-all duration-200 ease-[var(--ease-out)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#FF6B6B]"
                      />
                    </span>
                    <span className="mt-0.5 block text-sm leading-relaxed text-white/50">
                      {description}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Column 3: maker + suggestions */}
          <div
            className="animate-in fade-in slide-in-from-bottom-2 duration-500 ease-[var(--ease-out)] md:border-l md:border-white/12 md:pl-8 lg:pl-12"
            style={rise(650)}
          >
            <h2 className="text-xs font-medium uppercase tracking-[0.18em] text-[#FF6B6B]">
              Maker
            </h2>
            <p className="mt-5 font-heading text-lg font-medium">Prathamesh</p>
            <p className="mt-1.5 text-sm leading-relaxed text-white/60">
              Design engineer. I made CinePrint to collect alternative posters.
            </p>
            <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm">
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
            <div className="mt-7 border-t border-white/12 pt-5">
              <h3 className="text-sm font-semibold">Suggestions</h3>
              <p className="mt-1 text-sm leading-relaxed text-white/60">
                Feature ideas, bugs, or a poster to add.
              </p>
              <Link
                to="/submit"
                preload="intent"
                className={`mt-3.5 inline-flex min-h-11 items-center rounded-full bg-[#FF6B6B] px-5 text-sm font-semibold text-[#121212] transition-all duration-150 ease-[var(--ease-out)] hoverable:hover:bg-[#FF8585] active:scale-[0.97] ${focusRing}`}
              >
                Submit a poster
              </Link>
            </div>
          </div>
        </div>

        <p className="mt-12 max-w-2xl text-[11px] leading-relaxed text-white/40 sm:text-xs">
          {finePrint}
        </p>
      </section>
    </main>
  );
}
