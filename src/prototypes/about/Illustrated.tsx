import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { PosterImage } from "@/components/PosterImage";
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
 * Illustrated — ledger with thumbnails: every explore row carries a small
 * poster cover, so the table stays catalogue-like but visual.
 */
export function IllustratedAbout({ posters, stats }: AboutVariantProps) {
  const strip = posters.slice(0, 5);
  return (
    <main className="flex-grow pb-16">
      <HeroTop posters={posters} />

      <section className="page-shell mt-14 sm:mt-16">
        <div
          className="animate-in fade-in slide-in-from-bottom-2 overflow-hidden rounded-xl border border-white/15 duration-500 ease-[var(--ease-out)]"
          style={rise(450)}
        >
          <table className="w-full border-collapse text-left">
            <caption className="sr-only">Archive statistics and ways to explore CinePrint</caption>
            <tbody>
              {stats.map((cell) => (
                <tr key={cell.label} className="border-b border-white/10">
                  <th
                    scope="row"
                    className="px-4 py-3.5 pl-4 text-xs font-medium uppercase tracking-[0.14em] text-white/45 sm:px-5 sm:pl-20"
                  >
                    {cell.label}
                  </th>
                  <td className="hidden px-2 py-3.5 text-sm text-white/40 sm:table-cell">
                    in the archive
                  </td>
                  <td className="px-4 py-3.5 pr-4 text-right font-heading text-lg font-semibold tabular-nums sm:px-5 sm:pr-5">
                    {cell.value}
                  </td>
                </tr>
              ))}
              {exploreTiles.map(({ to, label, description }, i) => {
                const cover = strip[i % strip.length];
                return (
                  <tr
                    key={label}
                    className="group border-b border-white/10 transition-colors duration-150 last:border-b-0 hover:bg-white/[0.04]"
                  >
                    <th
                      scope="row"
                      className="px-4 py-2.5 text-[15px] font-medium uppercase tracking-[0.14em] text-white/85 sm:px-5"
                    >
                      <Link
                        to={to}
                        preload="intent"
                        className={`flex items-center gap-3.5 ${focusRing}`}
                      >
                        {cover && (
                          <span className="block aspect-[2/3] w-9 shrink-0 overflow-hidden rounded transition-transform duration-200 ease-[var(--ease-out)] group-hover:scale-[1.06]">
                            <PosterImage
                              poster={cover}
                              purpose="gallery"
                              loading="lazy"
                              decoding="async"
                              alt=""
                              className="h-full w-full object-cover"
                            />
                          </span>
                        )}
                        <span className="transition-colors duration-150 group-hover:text-[#FF8585]">
                          {label}
                        </span>
                      </Link>
                    </th>
                    <td className="hidden px-2 py-2.5 text-sm text-white/50 sm:table-cell">
                      {description}
                    </td>
                    <td className="px-4 py-2.5 pr-4 text-right sm:px-5 sm:pr-5">
                      <Link
                        to={to}
                        preload="intent"
                        aria-label={`Go to ${label}`}
                        tabIndex={-1}
                        className={`inline-flex text-white/35 transition-all duration-200 ease-[var(--ease-out)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#FF6B6B] ${focusRing}`}
                      >
                        <ArrowUpRight size={17} />
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div
          className="animate-in fade-in slide-in-from-bottom-2 mt-8 flex flex-wrap items-center gap-x-10 gap-y-5 duration-500 ease-[var(--ease-out)]"
          style={rise(550)}
        >
          <div className="min-w-0">
            <h2 className="font-heading text-xl font-medium">
              Prathamesh{" "}
              <span className="ml-2 text-sm font-normal text-white/50">
                Design engineer. I made CinePrint to collect alternative posters.
              </span>
            </h2>
            <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm">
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
          {finePrint}
        </p>
      </section>
    </main>
  );
}
