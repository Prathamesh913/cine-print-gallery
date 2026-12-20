import { useEffect, useRef, useState, type PointerEvent } from "react";
import { PosterImage } from "@/components/PosterImage";
import type { Poster } from "@/lib/posters";

/**
 * Shared frameless Link styles for collection entries rendered with
 * FolderCardBody. Callers own the <Link> so every destination stays in SSR.
 */
export const folderCardLinkClass =
  "group relative flex flex-col rounded-lg active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B6B] focus-visible:ring-offset-2 focus-visible:ring-offset-black";

interface Props {
  name: string;
  count: number;
  /** Up to four posters, ordered front to back. */
  covers: Poster[];
  /**
   * Meaningful alt for the front print. Directory pages pass the
   * representative's title/artist so the artwork stays crawlable; the
   * homepage rail leaves it out and keeps the stack decorative (its link has
   * an aria-label).
   */
  frontAlt?: string;
}

/**
 * The CinePrint "Open" collection stack: a quiet, frameless vertical pile of
 * prints directly on the dark canvas (6px stepped edges at rest). On hover or
 * keyboard focus the stack expands upward and slightly right to reveal the
 * prints inside; moving a mouse horizontally scrubs which cover leads.
 */
export function FolderCardBody({ name, count, covers, frontAlt }: Props) {
  const fan = covers.filter(Boolean).slice(0, 4);
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const link = rootRef.current?.closest("a");
    if (!link) return;
    const handleFocus = () => setOpen(true);
    const handleBlur = () => {
      setOpen(false);
      setActive(0);
    };
    link.addEventListener("focus", handleFocus);
    link.addEventListener("blur", handleBlur);
    return () => {
      link.removeEventListener("focus", handleFocus);
      link.removeEventListener("blur", handleBlur);
    };
  }, []);

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse") return;
    if (!open) setOpen(true);
    if (fan.length <= 1) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const ratio = Math.min(0.999, Math.max(0, (event.clientX - rect.left) / rect.width));
    const next = Math.floor(ratio * fan.length);
    if (next !== active) setActive(next);
  };

  const handlePointerLeave = () => {
    setOpen(false);
    setActive(0);
  };

  const altFor = (index: number) =>
    frontAlt ? (index === 0 ? frontAlt : `${name} poster artwork`) : "";

  return (
    <div ref={rootRef} className="flex w-full flex-col">
      {/* Reserve headroom so expanding upward never shifts surrounding layout */}
      <div
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className="relative pt-[52px]"
      >
        <div className="relative aspect-[2/3] w-full bg-transparent">
          {fan.length === 0 ? (
            <div className="h-full w-full rounded-lg border border-white/12 bg-[#141414]" />
          ) : (
            fan.map((poster, i) => {
              const depth = (i - active + fan.length) % fan.length;
              const stepY = open ? -17 : -6;
              const stepX = open ? 6 : 0;
              const translateY = depth * stepY;
              const translateX = depth * stepX;
              const scale = open
                ? Math.max(0.84, 1 - depth * 0.05)
                : Math.max(0.91, 1 - depth * 0.03);
              const zIndex = fan.length - depth;
              const scrimOpacity =
                depth === 0 ? 0 : open ? Math.min(0.45, depth * 0.14) : Math.min(0.7, depth * 0.28);

              return (
                <div
                  key={poster.id}
                  style={{
                    zIndex,
                    transform: `translate(${translateX}px, ${translateY}px) scale(${scale})`,
                  }}
                  className={`absolute inset-0 origin-top-left overflow-hidden rounded-lg border bg-[#141414] transition-[transform,border-color,box-shadow] duration-[260ms] ease-[var(--ease-out)] motion-reduce:transition-none ${
                    depth === 0
                      ? "border-white/20 shadow-[0_14px_32px_rgba(0,0,0,0.65)]"
                      : "border-white/12"
                  }`}
                >
                  <PosterImage
                    poster={poster}
                    purpose="gallery"
                    loading="lazy"
                    alt={altFor(i)}
                    className="h-full w-full object-cover"
                  />
                  <div
                    aria-hidden="true"
                    style={{ opacity: scrimOpacity }}
                    className="pointer-events-none absolute inset-0 bg-black transition-opacity duration-[240ms] ease-[var(--ease-out)] motion-reduce:transition-none"
                  />
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Minimal inline metadata — count swaps to position index while open */}
      <div className="mt-3 flex items-baseline justify-between gap-2">
        <h3 className="min-w-0 truncate font-heading text-[15px] font-semibold leading-snug text-[#F5F5F5]">
          {name}
        </h3>
        <span
          className={`shrink-0 text-sm tabular-nums transition-colors duration-150 ease-[var(--ease-out)] motion-reduce:transition-none ${
            open && fan.length > 1 ? "text-[#FF6B6B]" : "text-white/50"
          }`}
        >
          {open && fan.length > 1 ? `${active + 1} / ${fan.length}` : count}
        </span>
      </div>
    </div>
  );
}
