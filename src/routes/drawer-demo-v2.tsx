import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import { fetchNotionPosters } from "@/lib/notion";
import { PosterImage } from "@/components/PosterImage";
import {
  RoundedDrawer,
  RoundedDrawerProvider,
  RoundedDrawerTrigger,
  RoundedDrawerContent,
  RoundedDrawerHeader,
  RoundedDrawerTitle,
  RoundedDrawerClose,
  RoundedDrawerFooter,
} from "rounded-drawer";

export const Route = createFileRoute("/drawer-demo-v2")({
  loader: async () => ({ posters: await fetchNotionPosters() }),
  component: DrawerDemo,
});

const drawerVars = {
  "--rd-sheet-size": "min(72dvh, calc(100dvh - 32px))",
  "--rounded-drawer-background": "#111111",
  "--rounded-drawer-surface": "#1A1A1A",
  "--rounded-drawer-text": "#F5F5F5",
  "--rounded-drawer-close-surface": "#262626",
  "--rounded-drawer-accent": "#FF6B6B",
} as React.CSSProperties;

function Chip({
  active,
  children,
  onClick,
}: {
  active: boolean;
  children: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`inline-flex min-h-10 items-center rounded-full border px-4 text-[13px] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B6B] ${
        active
          ? "border-[#FF6B6B] bg-[#FF6B6B]/15 text-[#FF8585]"
          : "border-white/15 text-white/60 hover:border-white/30 hover:text-white/85"
      }`}
    >
      {children}
    </button>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mt-6 text-left">
      <p className="text-[11px] uppercase tracking-[0.18em] text-white/40">{title}</p>
      <div className="mt-3 flex flex-wrap gap-2">{children}</div>
    </div>
  );
}


function DrawerDemo() {
  const { posters } = Route.useLoaderData();
  const [open, setOpen] = useState(false);

  // Prototype hook for device verification: /drawer-demo?open=1 opens the sheet.
  useEffect(() => {
    const value = new URLSearchParams(window.location.search).get("open");
    if (value === "1" || value === "true") setOpen(true);
  }, []);
  const [sort, setSort] = useState("Featured");
  const [styles, setStyles] = useState<string[]>([]);
  const [decades, setDecades] = useState<string[]>([]);

  const styleOptions = useMemo(
    () => Array.from(new Set(posters.map((poster) => poster.style).filter(Boolean))).slice(0, 6),
    [posters],
  );
  const decadeOptions = useMemo(() => {
    const set = new Set<string>();
    for (const poster of posters) {
      if (poster.year) set.add(`${Math.floor(poster.year / 10) * 10}s`);
    }
    return Array.from(set).sort();
  }, [posters]);

  const visible = useMemo(() => {
    let list = posters;
    if (styles.length > 0) list = list.filter((poster) => styles.includes(poster.style));
    if (decades.length > 0) {
      list = list.filter((poster) => decades.includes(`${Math.floor(poster.year / 10) * 10}s`));
    }
    if (sort === "Newest") list = [...list].sort((a, b) => b.year - a.year);
    if (sort === "A–Z") list = [...list].sort((a, b) => a.title.localeCompare(b.title));
    return list;
  }, [posters, styles, decades, sort]);

  const toggle = (value: string, list: string[], set: (next: string[]) => void) => {
    set(list.includes(value) ? list.filter((item) => item !== value) : [...list, value]);
  };
  const activeCount = styles.length + decades.length;

  return (
    <RoundedDrawerProvider>
      <div className="relative flex h-[100svh] flex-col overflow-hidden bg-black text-[#F5F5F5]">
        <style>{`:root { --rounded-drawer-z-index: 50; }`}</style>
        <header className="flex shrink-0 items-center justify-between px-4 pb-3 pt-4">
          <span className="font-display text-2xl tracking-[0.12em]">CINEPRINT</span>
          <span className="text-[11px] uppercase tracking-[0.18em] text-white/40">
            {visible.length} prints
          </span>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-32">
          <div className="grid grid-cols-2 gap-3">
            {visible.slice(0, 20).map((poster) => (
              <div
                key={poster.id}
                className="relative aspect-[2/3] overflow-hidden rounded-lg bg-[#1E1E1E]"
              >
                <PosterImage
                  poster={poster}
                  purpose="gallery"
                  loading="lazy"
                  alt={`${poster.title} by ${poster.artist}`}
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent p-2">
                  <p className="truncate font-display text-sm uppercase tracking-[0.06em]">
                    {poster.title}
                  </p>
                  <p className="truncate text-[10px] text-white/50">{poster.artist}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div
          className="pointer-events-none absolute inset-x-0 bg-gradient-to-t from-black via-black/70 to-transparent px-4 pb-[max(2rem,env(safe-area-inset-bottom))] pt-10"
          style={{ bottom: "calc(100dvh - var(--rd-visible-bottom, 100dvh))" }}
        >
          <RoundedDrawer open={open} onOpenChange={setOpen}>
            <RoundedDrawerTrigger
              className="pointer-events-auto mx-auto flex min-h-12 items-center gap-2 rounded-full bg-[#FF6B6B] px-6 text-[15px] font-semibold text-[#121212] transition-[transform,background-color] duration-150 active:scale-[0.98] data-[popup-open]:pointer-events-none"
            >
              <SlidersHorizontal className="size-4" />
              Filters
              {activeCount > 0 && (
                <span className="rounded-full bg-black/20 px-1.5 text-[12px] tabular-nums">
                  {activeCount}
                </span>
              )}
            </RoundedDrawerTrigger>

            <RoundedDrawerContent style={drawerVars}>
              <RoundedDrawerHeader className="flex items-center justify-between">
                <RoundedDrawerTitle className="font-display text-[22px] uppercase tracking-[0.08em]">
                  Refine the archive
                </RoundedDrawerTitle>
                <RoundedDrawerClose
                  aria-label="Close filters"
                  className="flex size-8 items-center justify-center rounded-full text-white/60 transition-colors duration-150 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B6B]"
                >
                  <X className="size-4" />
                </RoundedDrawerClose>
              </RoundedDrawerHeader>

              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
                <Section title="Sort by">
                  {["Featured", "Newest", "A–Z"].map((option) => (
                    <Chip key={option} active={sort === option} onClick={() => setSort(option)}>
                      {option}
                    </Chip>
                  ))}
                </Section>

                <Section title="Style">
                  {styleOptions.map((option) => (
                    <Chip
                      key={option}
                      active={styles.includes(option)}
                      onClick={() => toggle(option, styles, setStyles)}
                    >
                      {option}
                    </Chip>
                  ))}
                </Section>

                <Section title="Decade">
                  {decadeOptions.map((option) => (
                    <Chip
                      key={option}
                      active={decades.includes(option)}
                      onClick={() => toggle(option, decades, setDecades)}
                    >
                      {option}
                    </Chip>
                  ))}
                </Section>
              </div>

              <RoundedDrawerFooter className="mt-6 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setSort("Featured");
                    setStyles([]);
                    setDecades([]);
                  }}
                  className="min-h-12 flex-1 rounded-full border border-white/15 text-[14px] font-medium text-white/70 transition-colors duration-150 hover:border-white/30 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B6B]"
                >
                  Clear all
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="min-h-12 flex-[1.4] rounded-full bg-[#FF6B6B] text-[14px] font-semibold text-[#121212] transition-[transform,background-color] duration-150 hover:bg-[#FF8585] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B6B]"
                >
                  Show {visible.length} posters
                </button>
              </RoundedDrawerFooter>
            </RoundedDrawerContent>
          </RoundedDrawer>
        </div>
      </div>
    </RoundedDrawerProvider>
  );
}
