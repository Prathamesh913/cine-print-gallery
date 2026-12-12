import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useNavigate, useRouter, useRouterState } from "@tanstack/react-router";
import type { Poster } from "./posters";
import { Lightbox } from "@/components/Lightbox";

export interface OpenPosterOptions {
  sourceRect?: DOMRect | null;
}

interface LightboxSession {
  poster: Poster;
  posters: Poster[];
  sourceRect: DOMRect | null;
}

interface PosterLightboxContextValue {
  openPoster: (poster: Poster, posters?: Poster[], options?: OpenPosterOptions) => void;
}

const PosterLightboxContext = createContext<PosterLightboxContextValue | null>(null);

export function useOptionalPosterLightbox(): PosterLightboxContextValue | null {
  return useContext(PosterLightboxContext);
}

/**
 * Root-level lightbox host for in-app gallery clicks. Keeps the originating
 * gallery route mounted (preserving search/filters, Load More pagination, and
 * scroll position) by pushing a search-param entry masked as `/poster/$id`.
 */
export function PosterLightboxProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const navigate = useNavigate();
  const [session, setSession] = useState<LightboxSession | null>(null);
  const savedScrollRef = useRef<number>(0);
  const openingPendingRef = useRef(false);
  const navigatedRef = useRef(false);
  const pulseTimerRef = useRef<number | null>(null);
  const pulseRafRef = useRef<number | null>(null);
  const pulseTargetRef = useRef<HTMLElement | null>(null);

  const searchPosterId = useRouterState({
    select: (s) => (s.location.search as Record<string, unknown> | undefined)?.p as string | undefined,
  });
  const currentPathname = useRouterState({ select: (s) => s.location.pathname });
  const openedFromPathnameRef = useRef<string | null>(null);

  const clearPosterPulse = useCallback(() => {
    if (pulseRafRef.current !== null && typeof cancelAnimationFrame === "function") {
      cancelAnimationFrame(pulseRafRef.current);
      pulseRafRef.current = null;
    }
    if (pulseTimerRef.current !== null && typeof window !== "undefined") {
      window.clearTimeout(pulseTimerRef.current);
      pulseTimerRef.current = null;
    }
    if (pulseTargetRef.current) {
      pulseTargetRef.current.classList.remove("poster-return-pulse");
      pulseTargetRef.current = null;
    }
  }, []);

  const pulseReturningPoster = useCallback(
    (posterId: string) => {
      if (typeof document === "undefined" || typeof CSS === "undefined") return;
      clearPosterPulse();
      pulseRafRef.current = requestAnimationFrame(() => {
        pulseRafRef.current = null;
        const nodes = document.querySelectorAll<HTMLElement>(
          `[data-poster-source-id="${CSS.escape(posterId)}"]`,
        );
        for (const el of nodes) {
          if (el.closest(".lightbox-root") || el.closest(".sr-only")) continue;
          const rect = el.getBoundingClientRect();
          if (rect.width > 0 && rect.height > 0 && rect.bottom > 0 && rect.top < window.innerHeight) {
            el.classList.remove("poster-return-pulse");
            void el.offsetWidth;
            el.classList.add("poster-return-pulse");
            pulseTargetRef.current = el;
            pulseTimerRef.current = window.setTimeout(() => {
              el.classList.remove("poster-return-pulse");
              if (pulseTargetRef.current === el) {
                pulseTargetRef.current = null;
              }
              pulseTimerRef.current = null;
            }, 360);
            break;
          }
        }
      });
    },
    [clearPosterPulse],
  );

  useEffect(() => clearPosterPulse, [clearPosterPulse]);

  const openPoster = useCallback(
    (poster: Poster, posters: Poster[] = [poster], options?: OpenPosterOptions) => {
      if (typeof window !== "undefined") {
        savedScrollRef.current = window.scrollY;
      }
      clearPosterPulse();
      navigatedRef.current = false;
      openedFromPathnameRef.current = currentPathname;
      openingPendingRef.current = true;
      setSession({ poster, posters, sourceRect: options?.sourceRect ?? null });
      void navigate({
        to: ".",
        search: ((prev: Record<string, unknown> | undefined) => ({
          ...(prev ?? {}),
          p: poster.id,
        })) as never,
        mask: { to: "/poster/$id", params: { id: poster.id } },
        resetScroll: false,
      }).finally(() => {
        openingPendingRef.current = false;
      });
    },
    [clearPosterPulse, currentPathname, navigate],
  );

  const handleNavigate = useCallback(
    (nextPoster: Poster) => {
      navigatedRef.current = true;
      setSession((curr) =>
        curr
          ? { ...curr, poster: nextPoster, sourceRect: null }
          : { poster: nextPoster, posters: [nextPoster], sourceRect: null },
      );
      void navigate({
        to: ".",
        search: ((prev: Record<string, unknown> | undefined) => ({
          ...(prev ?? {}),
          p: nextPoster.id,
        })) as never,
        mask: { to: "/poster/$id", params: { id: nextPoster.id } },
        replace: true,
        resetScroll: false,
      });
    },
    [navigate],
  );

  const restoreScrollIfNeeded = useCallback(() => {
    const savedScroll = savedScrollRef.current;
    if (typeof window !== "undefined" && savedScroll > 0) {
      requestAnimationFrame(() => {
        if (Math.abs(window.scrollY - savedScroll) > 2) {
          window.scrollTo(0, savedScroll);
        }
      });
    }
  }, []);

  const handleClose = useCallback(() => {
    if (!session) return;
    const closingPosterId = session.poster.id;
    const shouldPulse = navigatedRef.current;
    navigatedRef.current = false;
    const hasSearchEntry = Boolean(searchPosterId);
    setSession(null);
    openedFromPathnameRef.current = null;
    if (hasSearchEntry) {
      router.history.back();
      restoreScrollIfNeeded();
    }
    if (shouldPulse) {
      pulseReturningPoster(closingPosterId);
    }
  }, [pulseReturningPoster, restoreScrollIfNeeded, router.history, searchPosterId, session]);

  // Close the overlay automatically on browser Back or when clicking an
  // internal link inside the Lightbox (e.g. artist profile or About).
  useEffect(() => {
    if (!session || openingPendingRef.current) return;
    if (searchPosterId) return;
    const closingPosterId = session.poster.id;
    const shouldPulse = navigatedRef.current;
    navigatedRef.current = false;
    const sameOriginPage = openedFromPathnameRef.current === currentPathname;
    setSession(null);
    openedFromPathnameRef.current = null;
    if (sameOriginPage) {
      restoreScrollIfNeeded();
      if (shouldPulse) {
        pulseReturningPoster(closingPosterId);
      }
    }
  }, [session, searchPosterId, currentPathname, restoreScrollIfNeeded, pulseReturningPoster]);

  const value = useMemo(() => ({ openPoster }), [openPoster]);

  return (
    <PosterLightboxContext.Provider value={value}>
      {children}
      {session && (
        <Lightbox
          poster={session.poster}
          posters={session.posters}
          initialSourceRect={session.sourceRect}
          onNavigate={handleNavigate}
          onClose={handleClose}
        />
      )}
    </PosterLightboxContext.Provider>
  );
}
