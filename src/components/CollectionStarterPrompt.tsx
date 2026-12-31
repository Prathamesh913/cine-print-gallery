import { useEffect, useState } from "react";
import { useLocation } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth";
import { useSaved } from "@/lib/saved";
import { useCollections } from "@/hooks/use-collections";
import { trackEvent } from "@/lib/events";

const DISMISSED_KEY = "cineprint:starter-prompt-dismissed";
const STARTERS = ["Horror picks", "Minimalist type", "My wall"] as const;
const focusRing = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B6B]";

export function CollectionStarterPrompt() {
  const pathname = useLocation({ select: (state) => state.pathname });
  const { user, signInWithGoogle, signingIn } = useAuth();
  const { saved } = useSaved();
  const { collections, create } = useCollections();
  const [dismissed, setDismissed] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    try {
      setDismissed(sessionStorage.getItem(DISMISSED_KEY) === "1");
    } catch {
      // Session storage may be blocked; prompt still works for this page view.
    }
  }, []);

  const thresholdReached = user ? saved.length >= 1 : saved.length >= 3;
  if (dismissed || !thresholdReached || collections.length > 0 || pathname === "/login") {
    return null;
  }

  const dismiss = () => {
    setDismissed(true);
    try {
      sessionStorage.setItem(DISMISSED_KEY, "1");
    } catch {
      // Ignore storage failures.
    }
    trackEvent("starter_prompt_dismiss");
  };

  const handleSignIn = async () => {
    setBusy(true);
    const result = await signInWithGoogle();
    setBusy(false);
    if (result.ok) trackEvent("starter_prompt_sign_in");
  };

  const handleStarter = async (name: string) => {
    setBusy(true);
    trackEvent("starter_collection_click", { starter: name, pinned: saved.length });
    await create({ name, posterIds: saved.slice(0, 200) });
    setBusy(false);
  };

  const anonymous = !user;

  return (
    <div
      role="region"
      aria-label="Save your posters"
      className="fixed bottom-4 left-1/2 z-30 w-[min(30rem,calc(100vw-2rem))] -translate-x-1/2 rounded-2xl border border-white/15 bg-[#1c1c1c] px-5 py-4 text-left shadow-2xl shadow-black/60"
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-[#F5F5F5]">
          {anonymous
            ? `${saved.length} poster${saved.length === 1 ? "" : "s"} pinned. Sign in to build collections.`
            : `Turn your ${saved.length} pinned poster${saved.length === 1 ? "" : "s"} into a collection.`}
        </p>
        <button
          type="button"
          onClick={dismiss}
          aria-label="Dismiss"
          className={`grid h-11 w-11 shrink-0 place-items-center rounded-full text-white/55 transition-colors hover:text-white ${focusRing}`}
        >
          ×
        </button>
      </div>

      {anonymous ? (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={busy || signingIn}
            onClick={handleSignIn}
            className={`inline-flex min-h-11 items-center justify-center rounded-full bg-[#FF6B6B] px-5 text-sm font-semibold text-[#121212] transition hover:bg-[#FF8585] disabled:opacity-60 ${focusRing}`}
          >
            Sign in with Google
          </button>
          <button
            type="button"
            onClick={dismiss}
            className={`inline-flex min-h-11 items-center rounded-full px-3 text-sm text-white/60 transition-colors hover:text-white ${focusRing}`}
          >
            Not now
          </button>
        </div>
      ) : (
        <div className="mt-3 flex flex-wrap gap-2">
          {STARTERS.map((name) => (
            <button
              key={name}
              type="button"
              disabled={busy}
              onClick={() => handleStarter(name)}
              className={`inline-flex min-h-11 items-center rounded-full border border-white/15 bg-white/5 px-4 text-sm text-[#F5F5F5] transition-colors hover:border-white/25 hover:bg-white/10 disabled:opacity-60 ${focusRing}`}
            >
              {name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
