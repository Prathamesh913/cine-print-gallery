import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth";
import { useEffect, useState, useRef } from "react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Save, MonitorSmartphone, Heart, Loader2 } from "lucide-react";
import { fetchNotionPosters } from "@/lib/notion";
import type { Poster } from "@/lib/posters";
import { PosterImage } from "@/components/PosterImage";
import { utilityHeadMeta } from "@/lib/seo";

interface LoginSearch {
  redirect?: string;
}

function isSafeInternalPath(path: string): boolean {
  if (!path.startsWith("/") || path.startsWith("//")) return false;
  // The URL parser folds backslashes into "/" and drops control characters, so
  // "/\evil.example" would resolve to "//evil.example" (another origin).
  // Reject those characters here rather than relying on the router's
  // normalisation to save us.
  if (path.includes("\\")) return false;
  for (const char of path) {
    const code = char.codePointAt(0) ?? 0;
    if (code < 0x20 || code === 0x7f) return false;
  }
  return true;
}

export const Route = createFileRoute("/login")({
  validateSearch: (input: Record<string, unknown>): LoginSearch => ({
    redirect: typeof input.redirect === "string" ? input.redirect : undefined,
  }),
  loader: () => fetchNotionPosters(),
  head: () =>
    utilityHeadMeta("Sign In — CinePrint", "Sign in to CinePrint to save your favorite posters."),
  component: LoginPage,
});

function LoginPage() {
  const { user, loading, signingIn, signInWithGoogle } = useAuth();
  const navigate = useNavigate();
  const { redirect } = Route.useSearch();
  const posters = Route.useLoaderData();
  const [error, setError] = useState<string | null>(null);

  const safeRedirect = redirect && isSafeInternalPath(redirect) ? redirect : "/";

  useEffect(() => {
    if (!loading && user) {
      navigate({ to: safeRedirect });
    }
  }, [user, loading, navigate, safeRedirect]);

  const handleSignIn = async () => {
    setError(null);
    const result = await signInWithGoogle();
    if (!result.ok && !result.redirecting) {
      setError(result.message);
    }
  };

  const displayPosters = posters.slice(0, 32);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el || displayPosters.length === 0) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const anim = el.animate([{ transform: "translateY(0)" }, { transform: "translateY(-50%)" }], {
      duration: 70000,
      iterations: Infinity,
      easing: "linear",
    });

    const section = el.closest(".scroll-section") as HTMLElement | null;
    if (!section) return () => anim.cancel();

    let rafId: number | null = null;
    let current = 1;
    let target = 1;

    function tick() {
      const diff = target - current;
      if (Math.abs(diff) < 0.003) {
        anim.playbackRate = target;
        current = target;
        rafId = null;
        return;
      }
      current += diff * 0.07;
      anim.playbackRate = current;
      rafId = requestAnimationFrame(tick);
    }

    const onEnter = () => {
      target = 0.25;
      if (!rafId) rafId = requestAnimationFrame(tick);
    };
    const onLeave = () => {
      target = 1;
      if (!rafId) rafId = requestAnimationFrame(tick);
    };

    section.addEventListener("mouseenter", onEnter);
    section.addEventListener("mouseleave", onLeave);

    return () => {
      anim.cancel();
      if (rafId) cancelAnimationFrame(rafId);
      section.removeEventListener("mouseenter", onEnter);
      section.removeEventListener("mouseleave", onLeave);
    };
  }, [displayPosters.length]);

  if (loading) {
    return (
      <div
        className="relative flex min-h-svh flex-col md:min-h-screen"
        style={{ backgroundColor: "#000000", color: "#F5F5F5" }}
      >
        <Header showSearch={false} variant="auth" />
        <main className="flex flex-1 items-center justify-center px-6 py-12">
          <div className="flex items-center gap-3 text-sm text-white/60" aria-live="polite">
            <Loader2 size={18} className="animate-spin" aria-hidden />
            Checking your session…
          </div>
        </main>
        <div className="max-md:hidden">
          <Footer />
        </div>
      </div>
    );
  }

  return (
    <div
      className="relative flex min-h-svh flex-col md:min-h-screen"
      style={{ backgroundColor: "#000000", color: "#F5F5F5" }}
    >
      <Header showSearch={false} variant="auth" />

      <main className="relative flex flex-1 flex-col max-md:min-h-[calc(100svh-3.5rem)] md:flex-row">
        {/* Scrim keeps the frameless sign-in legible over the poster wall */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-t from-black via-black/55 to-black/10"
        />

        {/* Login panel */}
        <section className="relative z-10 flex w-full flex-col justify-end px-6 pb-8 pt-16 max-md:flex-1 md:w-[36%] md:justify-center md:py-0 md:pl-8 md:pr-6 lg:pl-12">
          {/* Feathered gaussian blur behind the sign-in copy */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 backdrop-blur-[12px] [mask-image:radial-gradient(120%_75%_at_50%_78%,#000_35%,transparent_80%)] md:[mask-image:radial-gradient(95%_75%_at_32%_50%,#000_30%,transparent_78%)]"
          />
          <div className="relative w-full max-w-sm md:max-w-md">
            <div className="flex items-end justify-between gap-4">
              <h1 className="font-display text-[clamp(2.75rem,7svh,3.5rem)] leading-[0.85] tracking-[0.02em] text-white md:text-5xl">
                SIGN <span className="text-[#FF6B6B]">IN</span>
              </h1>
              <FrameIcon size={22} />
            </div>
            <p className="mt-3 text-[clamp(0.875rem,1.9svh,1.05rem)] text-white/65 md:text-sm">
              {posters.length > 0
                ? `${posters.length.toLocaleString()} posters are waiting. Keep the ones you love.`
                : "Your gallery is waiting. Keep the posters you love."}
            </p>

            <div className="mt-[clamp(1rem,3svh,1.5rem)] flex flex-wrap gap-x-5 gap-y-2">
              <div className="flex items-center gap-1.5">
                <span className="flex size-[clamp(1.5rem,3.4svh,1.9rem)] shrink-0 items-center justify-center rounded-full bg-[#FF6B6B]/10 md:size-6">
                  <Save size={11} className="text-[#FF6B6B]" />
                </span>
                <span className="text-[clamp(0.75rem,1.6svh,0.9rem)] text-white/60 md:text-xs">
                  Save
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="flex size-[clamp(1.5rem,3.4svh,1.9rem)] shrink-0 items-center justify-center rounded-full bg-[#FF6B6B]/10 md:size-6">
                  <MonitorSmartphone size={11} className="text-[#FF6B6B]" />
                </span>
                <span className="text-[clamp(0.75rem,1.6svh,0.9rem)] text-white/60 md:text-xs">
                  Sync
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="flex size-[clamp(1.5rem,3.4svh,1.9rem)] shrink-0 items-center justify-center rounded-full bg-[#FF6B6B]/10 md:size-6">
                  <Heart size={11} className="text-[#FF6B6B]" />
                </span>
                <span className="text-[clamp(0.75rem,1.6svh,0.9rem)] text-white/60 md:text-xs">
                  Curate
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleSignIn}
              disabled={signingIn}
              aria-busy={signingIn}
              aria-describedby={error ? "login-error" : undefined}
              className="mt-[clamp(1.5rem,4svh,2rem)] inline-flex w-full items-center justify-center gap-3 rounded-full bg-[#FF6B6B] px-[clamp(1.25rem,4vw,1.5rem)] py-[clamp(0.8rem,2.4svh,1.15rem)] text-[clamp(0.875rem,1.9svh,1rem)] font-semibold text-[#121212] shadow-lg shadow-[#FF6B6B]/20 transition-[transform,background-color,box-shadow] duration-200 ease-[var(--ease-out)] hoverable:hover:bg-[#FF8585] hoverable:hover:shadow-[#FF6B6B]/30 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B6B]/80 focus-visible:ring-offset-2 focus-visible:ring-offset-black disabled:pointer-events-none disabled:opacity-60 md:px-6 md:py-3 md:text-sm"
            >
              {signingIn ? (
                <Loader2 size={20} className="animate-spin text-[#121212]" aria-hidden />
              ) : (
                <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden>
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
              )}
              {signingIn ? "Signing in…" : "Sign in with Google"}
            </button>

            {error && (
              <p
                id="login-error"
                role="alert"
                className="mt-3 rounded-lg border border-red-400/30 bg-red-400/10 px-3 py-2.5 text-sm text-red-200"
              >
                {error}
              </p>
            )}

            <p className="mt-4 text-[clamp(0.75rem,1.55svh,0.875rem)] text-white/55 md:text-xs">
              Only Google sign-in — no password to manage.
            </p>

            <p className="mt-3 text-[clamp(0.75rem,1.55svh,0.875rem)] text-white/65 md:text-xs">
              By signing in, you agree to our{" "}
              <Link
                to="/privacy"
                className="underline underline-offset-2 transition-colors duration-150 hoverable:hover:text-white/70"
              >
                Privacy Policy
              </Link>
              .
            </p>
          </div>
        </section>

        {/* Auto-scrolling poster showcase */}
        <section
          className="scroll-section absolute inset-0 overflow-hidden border-white/5 md:relative md:inset-auto md:flex-1 md:border-l"
          style={{
            maskImage:
              "linear-gradient(to bottom, transparent 0%, #000 12%, #000 88%, transparent 100%)",
            WebkitMaskImage:
              "linear-gradient(to bottom, transparent 0%, #000 12%, #000 88%, transparent 100%)",
          }}
        >
          {displayPosters.length > 0 ? (
            <div className="absolute inset-0">
              <div ref={scrollRef} className="will-change-transform">
                <div className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-3 sm:p-6 lg:grid-cols-3 xl:grid-cols-4">
                  {displayPosters.map((poster) => (
                    <VisualPosterCard key={poster.id} poster={poster} />
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-3 sm:p-6 lg:grid-cols-3 xl:grid-cols-4">
                  {displayPosters.map((poster) => (
                    <VisualPosterCard key={`dup-${poster.id}`} poster={poster} />
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="flex h-full items-center justify-center">
              <div className="rounded-xl bg-white/[0.06] p-6 text-center">
                <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-lg bg-[#FF6B6B]/5">
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#FF6B6B"
                    strokeWidth="2"
                    strokeLinecap="square"
                  >
                    <path d="M3 3 H9 M3 3 V9" />
                    <path d="M21 21 H15 M21 21 V15" />
                  </svg>
                </div>
                <p className="mt-3 text-xs text-white/30">Loading gallery…</p>
              </div>
            </div>
          )}
        </section>
      </main>

      <div className="max-md:hidden">
        <Footer />
      </div>
    </div>
  );
}

function VisualPosterCard({ poster }: { poster: Poster }) {
  const [loaded, setLoaded] = useState(false);

  return (
    <div
      className="relative w-full overflow-hidden rounded-lg"
      style={{ aspectRatio: "2 / 3", backgroundColor: "#1E1E1E" }}
    >
      {!loaded && <div className="absolute inset-0 animate-pulse bg-white/5" />}
      <PosterImage
        poster={poster}
        purpose="gallery"
        alt=""
        loading="lazy"
        onLoad={() => setLoaded(true)}
        className={`h-full w-full object-cover transition-opacity duration-200 ease-[var(--ease-out)] ${loaded ? "opacity-100" : "opacity-0"}`}
      />
    </div>
  );
}

function FrameIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="#FF6B6B"
      strokeWidth="2"
      strokeLinecap="square"
    >
      <path d="M3 3 H9 M3 3 V9" />
      <path d="M21 21 H15 M21 21 V15" />
    </svg>
  );
}
