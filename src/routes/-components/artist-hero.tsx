import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowUpDown, Check, ChevronDown, Globe } from "lucide-react";
import { PosterGrid } from "@/components/PosterGrid";
import { GalleryErrorBoundary } from "@/components/GalleryErrorBoundary";
import type { Poster } from "@/lib/posters";
import {
  artistDescription,
  artistStyles,
  contextualCoArtists,
  focusRing,
  sortArtistPosters,
  type ArtistSort,
} from "./artist-profile-data";

interface ArtistHeroProps {
  slug: string;
  artistName: string;
  artistUrl?: string;
  posters: Poster[];
}

const SORT_OPTIONS: { value: ArtistSort; label: string }[] = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "title", label: "Title A–Z" },
];

export function ArtistHero({ slug, artistName, artistUrl, posters }: ArtistHeroProps) {
  const [style, setStyle] = useState("All");
  const [sort, setSort] = useState<ArtistSort>("newest");
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRootRef = useRef<HTMLDivElement>(null);
  const menuTriggerRef = useRef<HTMLButtonElement>(null);

  const styles = useMemo(() => artistStyles(posters), [posters]);
  const filtered = useMemo(
    () =>
      sortArtistPosters(style === "All" ? posters : posters.filter((p) => p.style === style), sort),
    [posters, style, sort],
  );

  const coArtists = useMemo(
    () => contextualCoArtists(filtered, artistName, slug),
    [filtered, artistName, slug],
  );
  const description = useMemo(() => artistDescription(artistName, posters), [artistName, posters]);
  const activeSortLabel =
    SORT_OPTIONS.find((option) => option.value === sort)?.label ?? "Newest first";

  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (menuRootRef.current && !menuRootRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
        menuTriggerRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  return (
    <main className="page-shell flex-grow pb-16 pt-10">
      <Link
        to="/"
        preload="intent"
        className={`inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-full border border-white/15 bg-white/5 px-4 text-sm text-white/80 transition-colors duration-150 ease-[var(--ease-out)] hover:border-white/25 hover:bg-white/10 hover:text-[#FF6B6B] ${focusRing}`}
      >
        <ArrowLeft size={12} />
        <span>Gallery</span>
      </Link>

      <div className="mt-8 grid gap-10 lg:grid-cols-[240px_1fr] lg:gap-14">
        <aside className="lg:sticky lg:top-28 lg:self-start">
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-[#FF6B6B]">Artist</p>
          <h1 className="mt-3 break-words font-display text-4xl uppercase leading-none tracking-tight text-[#F5F5F5] lg:text-5xl">
            {artistName}
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-white/65">{description}</p>
          <p className="mt-3 text-xs tabular-nums text-white/45">
            {filtered.length} of {posters.length} shown
          </p>

          {artistUrl && (
            <a
              href={artistUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={`mt-5 inline-flex min-h-11 items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 text-sm text-[#F5F5F5] transition duration-150 ease-[var(--ease-out)] hover:border-white/25 hover:bg-white/10 active:scale-95 ${focusRing}`}
            >
              <Globe size={14} />
              <span>Visit Portfolio</span>
            </a>
          )}

          {coArtists.length > 0 && (
            <div className="mt-8">
              <h2 className="text-xs font-medium uppercase tracking-[0.14em] text-white/45">
                Paired in this selection
              </h2>
              <ul className="mt-3 divide-y divide-white/10 border-t border-white/10">
                {coArtists.map((coArtist) => (
                  <li key={coArtist.slug}>
                    <Link
                      to="/artist/$slug"
                      params={{ slug: coArtist.slug }}
                      preload="intent"
                      className={`flex min-h-11 items-center justify-between gap-2 text-sm text-white/75 transition-colors duration-150 hoverable:hover:text-[#FF8585] ${focusRing}`}
                    >
                      <span className="truncate">{coArtist.name}</span>
                      <span aria-hidden className="font-display text-sm text-[#FF6B6B]">
                        {coArtist.name.charAt(0).toUpperCase()}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>

        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-white/15">
            <div
              className="flex min-w-0 flex-wrap items-center gap-x-5 gap-y-1"
              role="tablist"
              aria-label="Poster styles"
            >
              {[["All", posters.length], ...styles].map(([s, count]) => (
                <button
                  key={s}
                  type="button"
                  role="tab"
                  aria-selected={style === s}
                  onClick={() => setStyle(String(s))}
                  className={`relative -mb-px flex min-h-11 items-center gap-2 border-b-2 text-sm transition-colors duration-150 ease-[var(--ease-out)] ${focusRing} ${
                    style === s
                      ? "border-[#FF6B6B] text-white"
                      : "border-transparent text-white/50 hoverable:hover:text-white/80"
                  }`}
                >
                  <span>{s}</span>
                  <span className="text-xs tabular-nums text-white/35">{count}</span>
                </button>
              ))}
            </div>

            <div
              ref={menuRootRef}
              className="relative ml-auto flex shrink-0 items-center self-stretch"
            >
              <button
                ref={menuTriggerRef}
                type="button"
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen((open) => !open)}
                className={`-mb-px flex min-h-11 items-center gap-2 border-b-2 text-xs transition-colors duration-150 ease-[var(--ease-out)] ${focusRing} ${
                  menuOpen
                    ? "border-[#FF6B6B] text-white"
                    : "border-transparent text-white/60 hoverable:hover:text-white"
                }`}
              >
                <ArrowUpDown size={12} aria-hidden className="text-white/40" />
                <span>{activeSortLabel}</span>
                <ChevronDown size={12} aria-hidden className="text-white/40" />
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  aria-label="Sort works"
                  className="absolute right-0 top-full z-30 mt-2 w-44 rounded-xl border border-white/15 bg-[#101010] p-1.5 shadow-2xl shadow-black/60"
                >
                  {SORT_OPTIONS.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      role="menuitemradio"
                      aria-checked={sort === option.value}
                      onClick={() => {
                        setSort(option.value);
                        setMenuOpen(false);
                        menuTriggerRef.current?.focus();
                      }}
                      className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs transition-colors ${focusRing} ${
                        sort === option.value
                          ? "bg-[#FF6B6B]/15 text-[#FF8585]"
                          : "text-white/70 hover:bg-white/5"
                      }`}
                    >
                      <span>{option.label}</span>
                      {sort === option.value && <Check size={13} aria-hidden />}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="mt-6">
            {filtered.length === 0 ? (
              <p className="py-12 text-sm text-white/60" role="status">
                No posters in this style.
              </p>
            ) : (
              <GalleryErrorBoundary>
                <PosterGrid posters={filtered} />
              </GalleryErrorBoundary>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
