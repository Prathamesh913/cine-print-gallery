import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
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
 * Dense — ledger, austere cut: no box, hairlines edge to edge, whole-row
 * explore links, and the maker block absorbed as the ledger's last rows.
 */
export function DenseAbout({ posters, stats }: AboutVariantProps) {
  return (
    <main className="flex-grow pb-16">
      <HeroTop posters={posters} />

      <section className="page-shell mt-14 sm:mt-16">
        <div
          className="animate-in fade-in slide-in-from-bottom-2 duration-500 ease-[var(--ease-out)]"
          style={rise(450)}
        >
          {/* Stats ledger */}
          <dl className="border-t border-white/20">
            {stats.map((cell) => (
              <div
                key={cell.label}
                className="flex items-baseline justify-between border-b border-white/12 py-3"
              >
                <dt className="text-xs font-medium uppercase tracking-[0.16em] text-white/55">
                  {cell.label}
                </dt>
                <dd className="font-heading text-xl font-semibold tabular-nums">{cell.value}</dd>
              </div>
            ))}
          </dl>

          {/* Explore ledger — whole rows are links */}
          <ul className="border-b border-white/20">
            {exploreTiles.map(({ to, label, description }) => (
              <li key={label} className="border-b border-white/12 last:border-b-0">
                <Link
                  to={to}
                  preload="intent"
                  className={`group grid min-h-11 grid-cols-[1fr_auto] items-baseline gap-x-6 px-2 py-3.5 transition-colors duration-150 ease-[var(--ease-out)] hoverable:hover:bg-white/[0.04] sm:grid-cols-[180px_1fr_auto] ${focusRing}`}
                >
                  <span className="text-sm font-semibold uppercase tracking-[0.14em] transition-colors duration-150 group-hover:text-[#FF8585]">
                    {label}
                  </span>
                  <span className="hidden text-sm text-white/50 sm:block">{description}</span>
                  <ArrowRight
                    size={16}
                    className="self-center text-white/35 transition-all duration-200 ease-[var(--ease-out)] group-hover:translate-x-0.5 group-hover:text-[#FF6B6B]"
                  />
                </Link>
              </li>
            ))}
          </ul>

          {/* Maker as ledger rows */}
          <div className="mt-10 grid gap-x-10 gap-y-5 sm:grid-cols-[180px_1fr_auto] sm:items-baseline">
            <h2 className="text-xs font-medium uppercase tracking-[0.16em] text-white/55">Maker</h2>
            <div>
              <p className="text-[15px] text-white/75">
                <span className="font-semibold text-white">Prathamesh</span> — Design engineer. I
                made CinePrint to collect alternative posters.
              </p>
              <ul className="mt-2.5 flex flex-wrap gap-x-5 gap-y-1.5 text-sm">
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
            </div>
            <div className="flex items-center gap-4">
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
        </div>

        <p className="mt-10 max-w-2xl text-[11px] leading-relaxed text-white/40 sm:text-xs">
          {finePrint}
        </p>
      </section>
    </main>
  );
}
