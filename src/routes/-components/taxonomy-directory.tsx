import { useMemo, useState } from "react";
import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { LayoutGrid } from "lucide-react";
import { FolderCardBody, folderCardLinkClass } from "@/components/FolderCard";
import { EmptyState } from "@/components/states";
import { filterTaxonomy, type TaxonomyEntry } from "@/lib/taxonomy";
import type { Poster } from "@/lib/posters";

export interface TaxonomyDirectoryEntry {
  slug: string;
  name: string;
  posterIds: string[];
  representative: Poster;
}

interface Props {
  heading: string;
  lede: string;
  searchLabel: string;
  searchPlaceholder: string;
  emptyTitle: string;
  emptyBody: string;
  entries: TaxonomyEntry<Poster>[];
  basePath: "/genre" | "/style";
  /** Optional override for the empty-catalogue state. Defaults to EmptyState. */
  emptyStateComponent?: React.ComponentType<{
    icon?: any; // eslint-disable-line @typescript-eslint/no-explicit-any
    title: string;
    body?: string;
    children?: any; // eslint-disable-line @typescript-eslint/no-explicit-any
  }>;
}

/**
 * Shared discovery directory for genres and styles. Every entry and its
 * link renders in the initial SSR HTML; the search box only filters
 * client-side and never removes destinations from the markup.
 */
function CardBody({ entry }: { entry: TaxonomyEntry<Poster> }) {
  return (
    <FolderCardBody
      name={entry.name}
      count={entry.posterIds.length}
      covers={entry.posters.slice(0, 4)}
      frontAlt={`${entry.representative.title} (${entry.representative.year}) by ${entry.representative.artist}`}
    />
  );
}

export function TaxonomyDirectory({
  heading,
  lede,
  searchLabel,
  searchPlaceholder,
  emptyTitle,
  emptyBody,
  entries,
  basePath,
  emptyStateComponent,
}: Props) {
  const [query, setQuery] = useState("");
  const visible = useMemo(() => filterTaxonomy(entries, query), [entries, query]);

  return (
    <div className="page-shell w-full max-w-6xl flex-grow py-10">
      <nav aria-label="Breadcrumb">
        <ol className="flex flex-wrap items-center gap-2 text-sm text-white/55">
          <li>
            <Link to="/" preload="intent" className="transition-colors hover:text-white/80">
              Home
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="text-white/85">
            {heading}
          </li>
        </ol>
      </nav>

      <h1 className="mt-6 text-3xl font-semibold leading-tight text-[#F5F5F5] font-heading sm:text-4xl">
        {heading}
      </h1>
      <p className="mt-3 max-w-[70ch] text-sm leading-relaxed text-white/65">{lede}</p>

      {entries.length > 0 && (
        <div className="mt-6">
          <label htmlFor="taxonomy-search" className="mb-1.5 block text-sm text-white/70">
            {searchLabel}
          </label>
          <input
            id="taxonomy-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={searchPlaceholder}
            autoComplete="off"
            className="w-full max-w-md rounded-full border border-white/15 bg-white/5 px-4 py-2.5 text-sm text-[#F5F5F5] placeholder:text-white/35 focus:border-[#FF6B6B] focus:outline-none"
          />
        </div>
      )}

      {entries.length === 0 ? (
        <div className="mt-10">
          {emptyStateComponent ? (
            <div className="flex min-h-[30vh] items-center justify-center">
              {(() => {
                const Comp = emptyStateComponent;
                return <Comp icon={LayoutGrid} title={emptyTitle} body={emptyBody} />;
              })()}
            </div>
          ) : (
            <EmptyState icon={LayoutGrid} title={emptyTitle} body={emptyBody}>
              <Link
                to="/"
                preload="intent"
                className="inline-flex min-h-11 items-center justify-center whitespace-nowrap rounded-full bg-[#FF6B6B] px-5 text-sm font-semibold text-[#121212] transition hover:bg-[#FF8585]"
              >
                Browse the gallery
              </Link>
            </EmptyState>
          )}
        </div>
      ) : visible.length === 0 ? (
        <p className="mt-10 text-sm text-white/60" role="status">
          No matches for &ldquo;{query.trim()}&rdquo; yet — try another term.
        </p>
      ) : (
        <>
          <p className="mt-6 text-sm text-white/55">
            {visible.length} {visible.length === 1 ? "category" : "categories"}
          </p>
          <ul className="mt-2 grid grid-cols-2 gap-x-5 gap-y-6 sm:grid-cols-3 lg:grid-cols-4">
            {visible.map((entry) => (
              <li key={entry.slug}>
                {basePath === "/genre" ? (
                  <Link
                    to="/genre/$slug"
                    params={{ slug: entry.slug }}
                    preload="intent"
                    aria-label={`${entry.name}, ${entry.posterIds.length} poster${entry.posterIds.length === 1 ? "" : "s"}`}
                    className={folderCardLinkClass}
                  >
                    <CardBody entry={entry} />
                  </Link>
                ) : (
                  <Link
                    to="/style/$slug"
                    params={{ slug: entry.slug }}
                    preload="intent"
                    aria-label={`${entry.name}, ${entry.posterIds.length} poster${entry.posterIds.length === 1 ? "" : "s"}`}
                    className={folderCardLinkClass}
                  >
                    <CardBody entry={entry} />
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
