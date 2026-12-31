import { useState, useEffect, useRef } from "react";
import { Link } from "@tanstack/react-router";
import { Heart } from "lucide-react";
import type { Poster } from "@/lib/posters";
import { useSaved } from "@/lib/saved";
import { useCornerSmoothing } from "@/lib/smoothing";
import { play } from "cuelume";
import { PosterImage } from "./PosterImage";
import { useOptionalPosterLightbox } from "@/lib/poster-lightbox";

interface Props {
  poster: Poster;
  galleryPosters?: Poster[];
  onContextMenu: (x: number, y: number, poster: Poster) => void;
  /** Optional badge overlaid at the top-left of the artwork (e.g. date added). */
  badge?: React.ReactNode;
}

// Global cache to track which image URLs have already finished loading
const loadedImages = new Set<string>();

export function PosterCard({ poster, galleryPosters, onContextMenu, badge }: Props) {
  const [loaded, setLoaded] = useState(() => loadedImages.has(poster.image));
  const { isSaved, toggle } = useSaved();
  const lightbox = useOptionalPosterLightbox();
  const saved = isSaved(poster.id);
  const imgRef = useRef<HTMLImageElement>(null);
  const touchTimerRef = useRef<NodeJS.Timeout | null>(null);
  const [longPressActive, setLongPressActive] = useState(false);
  const cardSmoothing = useCornerSmoothing<HTMLAnchorElement>(16, 60);

  useEffect(() => {
    // If image is already complete in DOM (e.g. from browser cache), set loaded immediately
    if (imgRef.current?.complete) {
      loadedImages.add(poster.image);
      setLoaded(true);
    }
  }, [poster.image]);

  useEffect(() => {
    return () => {
      if (touchTimerRef.current) {
        clearTimeout(touchTimerRef.current);
      }
    };
  }, []);

  const handleLoad = () => {
    loadedImages.add(poster.image);
    setLoaded(true);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    const touch = e.touches[0];
    const clientX = touch.clientX;
    const clientY = touch.clientY;

    setLongPressActive(false);
    touchTimerRef.current = setTimeout(() => {
      setLongPressActive(true);
      onContextMenu(clientX, clientY, poster);
    }, 500);
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchTimerRef.current) {
      clearTimeout(touchTimerRef.current);
    }
    if (longPressActive) {
      e.preventDefault();
    }
  };

  const handleTouchMove = () => {
    if (touchTimerRef.current) {
      clearTimeout(touchTimerRef.current);
    }
  };

  const handleRightClick = (e: React.MouseEvent) => {
    e.preventDefault();
    onContextMenu(e.clientX, e.clientY, poster);
  };

  // After a long-press the browser still fires click: suppress it so the
  // context-menu gesture never also follows the poster link. Plain left-clicks
  // open the in-app Lightbox overlay so the gallery keeps its state & scroll.
  const handleCardClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (longPressActive) {
      e.preventDefault();
      e.stopPropagation();
      setLongPressActive(false);
      return;
    }
    if (
      lightbox &&
      !e.defaultPrevented &&
      e.button === 0 &&
      !e.metaKey &&
      !e.ctrlKey &&
      !e.shiftKey &&
      !e.altKey
    ) {
      e.preventDefault();
      lightbox.openPoster(poster, galleryPosters ?? [poster], {
        sourceRect: e.currentTarget.getBoundingClientRect(),
      });
    }
  };

  return (
    <div className="group relative w-full">
      <Link
        ref={cardSmoothing.ref}
        data-poster-source-id={poster.id}
        to="/poster/$id"
        params={{ id: poster.id }}
        onClick={handleCardClick}
        onContextMenu={handleRightClick}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        onTouchMove={handleTouchMove}
        className="relative block w-full overflow-hidden text-left transition-transform duration-[160ms] ease-[var(--ease-out)] hoverable:hover:scale-[1.02] active:scale-[0.97] hoverable:hover:shadow-2xl"
        style={{ backgroundColor: "#1E1E1E", ...cardSmoothing.style }}
      >
        <div className="relative w-full" style={{ aspectRatio: "2 / 3" }}>
          {!loaded && <div className="absolute inset-0 bg-white/5 animate-pulse" />}
          <PosterImage
            poster={poster}
            purpose="gallery"
            ref={imgRef}
            alt={`${poster.title} (${poster.year}) by ${poster.artist}`}
            loading="lazy"
            onLoad={handleLoad}
            className={`h-full w-full object-cover transition-opacity duration-200 ease-[var(--ease-out)] ${loaded ? "opacity-100" : "opacity-0"}`}
          />

          <div className="pointer-events-none absolute inset-x-0 bottom-0 border-t border-white/5 bg-black/70 p-3 opacity-100 backdrop-blur-md transition-opacity duration-[160ms] ease-[var(--ease-out)] sm:opacity-0 hoverable:sm:group-hover:opacity-100">
            <p className="truncate text-sm font-medium text-[#F5F5F5]">
              {poster.title} <span className="text-white/60">· {poster.year}</span>
            </p>
            <p className="truncate text-xs text-white/60">by {poster.artist}</p>
          </div>
        </div>
      </Link>

      {badge && (
        <div className="pointer-events-none absolute left-2 top-2 z-10 opacity-100 transition-opacity duration-200 ease-[var(--ease-out)] hoverable:sm:group-hover:opacity-100 sm:opacity-0">
          {badge}
        </div>
      )}

      <button
        type="button"
        onClick={() => {
          const wasSaved = saved;
          toggle(poster.id);
          if (!wasSaved) {
            play("chime");
          }
        }}
        aria-label={saved ? "Unpin poster" : "Pin poster"}
        className="poster-pin-button absolute right-0 top-0 grid h-11 w-11 cursor-pointer place-items-center opacity-0 backdrop-blur-sm transition-opacity duration-200 ease-[var(--ease-out)] hoverable:group-hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B6B] sm:opacity-0"
        style={saved ? { opacity: 1 } : undefined}
      >
        <span className="grid h-8 w-8 place-items-center rounded-full bg-black/50">
          <Heart
            size={16}
            fill={saved ? "#FF6B6B" : "none"}
            stroke={saved ? "#FF6B6B" : "#F5F5F5"}
          />
        </span>
      </button>
    </div>
  );
}
