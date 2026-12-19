import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { fetchNotionPosters } from "@/lib/notion";
import { QuietAbout } from "@/prototypes/about/Quiet";
import { EditorialAbout } from "@/prototypes/about/Editorial";
import { PosterWallAbout } from "@/prototypes/about/PosterWall";
import type { AboutVariantProps } from "@/prototypes/about/shared";

// Isolated prototype surface for the About page. Nothing in production imports
// from here. Delete once a variant is promoted; see src/routes/-trending.tsx
// style restore notes in each variant file's sibling commits.
export const Route = createFileRoute("/prototypes/about")({
  loader: () => fetchNotionPosters(),
  component: AboutPrototype,
});

const VARIANTS = [
  { name: "Quiet", Component: QuietAbout },
  { name: "Editorial", Component: EditorialAbout },
  { name: "Poster Wall", Component: PosterWallAbout },
] as const;

/* Picker styles — verbatim from the prototype skill spec (PICKER.md). */
const PICKER_CSS = `
.proto-picker {
  position: fixed;
  bottom: 24px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 2147483647;
  display: flex;
  align-items: center;
  gap: 2px;
  padding: 4px;
  border-radius: 999px;
  background: rgba(10, 10, 10, 0.82);
  -webkit-backdrop-filter: blur(12px) saturate(1.4);
  backdrop-filter: blur(12px) saturate(1.4);
  box-shadow:
    0 0 0 1px rgba(255, 255, 255, 0.08) inset,
    0 8px 24px rgba(0, 0, 0, 0.24),
    0 2px 6px rgba(0, 0, 0, 0.12);
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  font-size: 13px;
  line-height: 1;
  -webkit-font-smoothing: antialiased;
  user-select: none;
  -webkit-user-select: none;
}
.proto-picker-highlight {
  position: absolute;
  top: 4px;
  left: 0;
  height: 28px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.12);
}
.proto-picker[data-ready] .proto-picker-highlight {
  transition:
    transform 250ms cubic-bezier(0.23, 1, 0.32, 1),
    width 250ms cubic-bezier(0.23, 1, 0.32, 1);
}
@media (prefers-reduced-motion: reduce) {
  .proto-picker[data-ready] .proto-picker-highlight { transition: none; }
}
.proto-picker-item {
  position: relative;
  display: flex;
  align-items: center;
  height: 28px;
  padding: 0 12px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: rgba(255, 255, 255, 0.55);
  font: inherit;
  cursor: pointer;
  transition:
    color 150ms ease-out,
    transform 160ms cubic-bezier(0.23, 1, 0.32, 1);
}
@media (hover: hover) and (pointer: fine) {
  .proto-picker-item:hover { color: rgba(255, 255, 255, 0.85); }
}
.proto-picker-item:active { transform: scale(0.97); }
.proto-picker-item:focus-visible {
  outline: 2px solid rgba(255, 255, 255, 0.4);
  outline-offset: 2px;
}
.proto-picker-item[data-active] { color: #fff; }
.proto-picker-divider {
  width: 1px;
  height: 16px;
  margin: 0 4px;
  background: rgba(255, 255, 255, 0.12);
}
.proto-picker-replay { padding: 0 10px; font-size: 14px; }
.proto-picker[data-position="top"] { bottom: auto; top: 24px; }
`;

function initialVariant(): number {
  if (typeof window === "undefined") return 0;
  const requested = parseInt(new URLSearchParams(window.location.search).get("v") ?? "", 10);
  return requested >= 1 && requested <= VARIANTS.length ? requested - 1 : 0;
}

function AboutPrototype() {
  const loaderData = Route.useLoaderData();
  const posters = Array.isArray(loaderData) ? loaderData : [];

  // Start at variant 1 on both server and client (reading ?v= during render
  // would hydration-mismatch); apply the URL param after mount.
  const [current, setCurrent] = useState(0);
  const [nonce, setNonce] = useState(0);
  const [ready, setReady] = useState(false);
  const pickerRef = useRef<HTMLElement>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [highlight, setHighlight] = useState({ width: 0, x: 0 });

  const moveHighlight = useCallback(() => {
    const el = itemRefs.current[current];
    if (!el) return;
    setHighlight({ width: el.offsetWidth, x: el.offsetLeft });
  }, [current]);

  useLayoutEffect(moveHighlight, [moveHighlight]);
  useEffect(() => {
    window.addEventListener("resize", moveHighlight);
    return () => window.removeEventListener("resize", moveHighlight);
  }, [moveHighlight]);

  // Initial highlight position must not animate.
  useEffect(() => {
    let raf2 = 0;
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => setReady(true));
    });
    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
    };
  }, []);

  const setActive = useCallback((i: number) => {
    if (i < 0 || i >= VARIANTS.length) return;
    setCurrent(i);
    setNonce((n) => n + 1);
    const url = new URL(window.location.href);
    url.searchParams.set("v", String(i + 1));
    window.history.replaceState(null, "", url);
  }, []);

  useEffect(() => {
    const requested = initialVariant();
    if (requested !== 0) setActive(requested);
    // Mount-only: apply ?v= once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const replay = useCallback(() => setNonce((n) => n + 1), []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (/^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) || target.isContentEditable)
      ) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const num = parseInt(e.key, 10);
      if (num >= 1 && num <= VARIANTS.length) setActive(num - 1);
      else if (e.key === "ArrowRight") setActive((current + 1) % VARIANTS.length);
      else if (e.key === "ArrowLeft") setActive((current - 1 + VARIANTS.length) % VARIANTS.length);
      else if (e.key === "r" || e.key === "R") replay();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [current, setActive, replay]);

  // Same stat derivation as the production About page.
  const stats: AboutVariantProps["stats"] = [];
  {
    const seen = new Set<string>();
    const styles = new Set<string>();
    for (const poster of posters) {
      const names =
        poster.artists && poster.artists.length > 0
          ? poster.artists.map((a) => a.name)
          : [poster.artist];
      for (const rawName of names) {
        const name = (rawName ?? "").trim();
        if (!name || name.toLowerCase() === "unknown") continue;
        seen.add(name.toLowerCase());
      }
      const style = (poster.style ?? "").trim();
      if (style && style.toLowerCase() !== "unknown") styles.add(style.toLowerCase());
    }
    stats.push({ value: posters.length, label: "Posters" });
    if (seen.size > 0) stats.push({ value: seen.size, label: "Artists" });
    if (styles.size > 1) stats.push({ value: styles.size, label: "Styles" });
  }

  const Active = VARIANTS[current].Component;

  return (
    <div
      className="flex min-h-screen flex-col"
      style={{ backgroundColor: "#000000", color: "#F5F5F5" }}
    >
      <style>{PICKER_CSS}</style>
      <Header showSearch={false} />
      <div key={`${current}-${nonce}`}>
        <Active posters={posters} stats={stats} />
      </div>
      <Footer />

      <nav
        ref={pickerRef}
        className="proto-picker"
        aria-label="Prototype variants"
        {...(ready ? { "data-ready": "" } : {})}
      >
        <span
          className="proto-picker-highlight"
          aria-hidden="true"
          style={{ width: highlight.width, transform: `translateX(${highlight.x}px)` }}
        />
        {VARIANTS.map((variant, i) => (
          <button
            key={variant.name}
            ref={(el) => {
              itemRefs.current[i] = el;
            }}
            type="button"
            className="proto-picker-item"
            data-active={i === current || undefined}
            aria-current={i === current ? "true" : undefined}
            onClick={() => setActive(i)}
          >
            {variant.name}
          </button>
        ))}
        <span className="proto-picker-divider" aria-hidden="true" />
        <button
          type="button"
          className="proto-picker-item proto-picker-replay"
          aria-label="Replay animation (R)"
          onClick={replay}
        >
          ↻
        </button>
      </nav>
    </div>
  );
}
