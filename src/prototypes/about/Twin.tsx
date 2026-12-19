import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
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
 * Twin — ledger, split in two: a stats table and an explore table side by
 * side under one shared header rule, maker spanning below both.
 */
export function TwinAbout({ posters, stats }: AboutVariantProps) {
  return (
    <main className="flex-grow pb-16">
      <HeroTop posters={posters} />

      <section className="page-shell mt-14 sm:mt-16">
        <div className="grid gap-6 md:grid-cols-2">
          {/* Stats table */}
          {stats.length > 0 && (
            <div
              className="animate-in fade-in slide-in-from-bottom-2 overflow-hidden rounded-xl border border-white/15 duration-500 ease-[var(--ease-out)]"
              style={rise(450)}
            >
              <h2 className="border-b border-white/15 bg-white/[0.04] px-5 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-white/60">
                The archive
              </h2>
              <table className="w-full border-collapse text-left">
                <caption className="sr-only">Archive statistics</caption>
                <tbody>
                  {stats.map((cell) => (
                    <tr key={cell.label} className="border-b border-white/10 last:border-b-0">
                      <th
                        scope="row"
                        className="px-5 py-4 text-sm font-medium uppercase tracking-[0.14em] text-white/55"
                      >
                        {cell.label}
                      </th>
                      <td className="px-5 py-4 text-right font-heading text-2xl font-semibold tabular-nums">
                        {cell.value}
                      </td>
                    </tr>
                  ))}
                  <tr className="border-t border-white/10">
                    <td colSpan={2} className="px-5 py-4">
                      <Link
                        to="/"
                        preload="intent"
                        className={`group inline-flex min-h-11 items-center gap-2 text-sm font-medium text-white/65 transition-colors duration-150 ease-[var(--ease-out)] hoverable:hover:text-[#FF8585] ${focusRing}`}
                      >
                        Browse the full wall
                        <ArrowUpRight
                          size={15}
                          className="transition-all duration-200 ease-[var(--ease-out)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#FF6B6B]"
                        />
                      </Link>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}

          {/* Explore table */}
          <nav
            aria-label="Explore CinePrint"
            className="animate-in fade-in slide-in-from-bottom-2 overflow-hidden rounded-xl border border-white/15 duration-500 ease-[var(--ease-out)]"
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
                    className={`group flex min-h-11 items-center justify-between gap-4 px-5 py-3.5 transition-colors duration-150 ease-[var(--ease-out)] hoverable:hover:bg-white/[0.04] ${focusRing}`}
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-[15px] font-medium transition-colors duration-150 group-hover:text-[#FF8585]">
                        {label}
                      </span>
                      <span className="block truncate text-[13px] text-white/50">
                        {description}
                      </span>
                    </span>
                    <ArrowUpRight
                      size={17}
                      className="shrink-0 text-white/35 transition-all duration-200 ease-[var(--ease-out)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#FF6B6B]"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        {/* Maker spanning both tables */}
        <div
          className="animate-in fade-in slide-in-from-bottom-2 mt-6 flex flex-wrap items-center gap-x-10 gap-y-5 rounded-xl border border-white/15 px-5 py-5 duration-500 ease-[var(--ease-out)] sm:px-6"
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
          {finePrint}
        </p>
      </section>
    </main>
  );
}
