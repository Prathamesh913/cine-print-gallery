import { track } from "@vercel/analytics/react";

type EventProperties = Record<string, string | number | boolean | null>;

/** Thin boundary around Vercel custom events; no-ops during SSR. */
export function trackEvent(name: string, properties?: EventProperties): void {
  if (typeof window === "undefined") return;
  track(name, properties);
}

const LAST_VISIT_KEY = "cineprint:last_visit";

/** Fires once per calendar day: first_visit or return_visit with days since last visit. */
export function trackVisit(): void {
  if (typeof window === "undefined") return;
  const today = new Date().toISOString().slice(0, 10);
  try {
    const previous = localStorage.getItem(LAST_VISIT_KEY);
    if (!previous) {
      trackEvent("first_visit");
    } else if (previous !== today) {
      const days = Math.max(0, Math.round((Date.parse(today) - Date.parse(previous)) / 86_400_000));
      trackEvent("return_visit", { days_since_last_visit: days });
    }
    localStorage.setItem(LAST_VISIT_KEY, today);
  } catch {
    // Storage may be blocked (private mode); never break rendering for analytics.
  }
}
