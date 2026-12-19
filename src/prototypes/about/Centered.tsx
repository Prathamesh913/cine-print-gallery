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
 * Centered — rest axis: symmetry. Everything below the mosaic centers into
 * one narrow column: a stats sentence, pill links, and a centered maker block.
 */
export function CenteredAbout({ posters, stats }: AboutVariantProps) {
  return (
    <main className="flex-grow pb-16">
      <HeroTop posters={posters} />

      <div className="mx-auto max-w-xl px-4">
        {stats.length > 0 && (
          <section
            aria-label="Archive statistics"
            className="animate-in fade-in slide-in-from-bottom-2 mt-16 text-center duration-500 ease-[var(--ease-out)]"
            style={rise(450)}
          >
            <p className="text-[15px] leading-relaxed text-white/60">
              {stats.map((cell, i) => (
                <span key={cell.label}>
                  {i > 0 && <span className="mx-2 text-white/30">·</span>}
                  <span className="font-semibold tabular-nums text-white">{cell.value}</span>{" "}
                  {cell.label.toLowerCase()}
                </span>
              ))}
            </p>
            <Link
              to="/"
              preload="intent"
              className={`group mt-3 inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-white/65 transition-colors duration-150 ease-[var(--ease-out)] hoverable:hover:text-[#FF6B6B] ${focusRing}`}
            >
              Browse the archive
              <ArrowRight
                size={14}
                className="transition-transform duration-200 ease-[var(--ease-out)] group-hover:translate-x-0.5"
              />
            </Link>
          </section>
        )}

        <nav
          aria-label="Explore CinePrint"
          className="animate-in fade-in slide-in-from-bottom-2 mt-14 text-center duration-500 ease-[var(--ease-out)]"
          style={rise(550)}
        >
          <h2 className="text-xs font-medium uppercase tracking-[0.18em] text-white/45">Explore</h2>
          <ul className="mt-6 flex flex-wrap justify-center gap-x-8 gap-y-6">
            {exploreTiles.map(({ to, label, description }) => (
              <li key={label} className="w-36">
                <Link
                  to={to}
                  preload="intent"
                  className={`inline-flex min-h-11 items-center rounded-full border border-white/18 bg-white/[0.04] px-5 text-sm font-medium transition-all duration-150 ease-[var(--ease-out)] hoverable:hover:-translate-y-px hoverable:hover:border-[#FF6B6B]/60 hoverable:hover:text-[#FF8585] active:scale-[0.97] ${focusRing}`}
                >
                  {label}
                </Link>
                <p className="mt-2 text-xs leading-relaxed text-white/45">{description}</p>
              </li>
            ))}
          </ul>
        </nav>

        <section
          className="animate-in fade-in slide-in-from-bottom-2 mt-16 border-t border-white/12 pt-10 text-center duration-500 ease-[var(--ease-out)]"
          style={rise(650)}
        >
          <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-[#FF6B6B]">
            <span className="font-heading text-lg font-semibold text-[#121212]">P</span>
          </div>
          <h2 className="mt-4 font-heading text-2xl font-medium">Prathamesh</h2>
          <p className="mx-auto mt-2 max-w-sm text-[15px] leading-relaxed text-white/65">
            Design engineer. I made CinePrint to collect alternative posters.
          </p>
          <ul className="mt-5 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm">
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
          <p className="mt-8 text-sm text-white/60">Feature ideas, bugs, or a poster to add.</p>
          <Link
            to="/submit"
            preload="intent"
            className={`mt-3.5 inline-flex min-h-11 items-center rounded-full bg-[#FF6B6B] px-6 text-sm font-semibold text-[#121212] transition-all duration-150 ease-[var(--ease-out)] hoverable:hover:bg-[#FF8585] active:scale-[0.97] ${focusRing}`}
          >
            Submit a poster
          </Link>
        </section>

        <p className="mx-auto mt-14 max-w-md text-center text-[11px] leading-relaxed text-white/40 sm:text-xs">
          {finePrint}
        </p>
      </div>
    </main>
  );
}
