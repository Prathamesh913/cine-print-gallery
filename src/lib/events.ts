import { recordProductEvent } from "./analytics-ingest";

type EventProperties = Record<string, string | number | boolean | null>;

const VISIT_KEY = "cineprint:last_visit";
const DISTINCT_ID_KEY = "cineprint:analytics_id";

function distinctId(): string | null {
  try {
    const existing = localStorage.getItem(DISTINCT_ID_KEY);
    if (existing) return existing;
    const generated =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    localStorage.setItem(DISTINCT_ID_KEY, generated);
    return generated;
  } catch {
    return null;
  }
}

/** Fire-and-forget product analytics through the same-origin server function. */
export function trackEvent(name: string, properties?: EventProperties): void {
  if (typeof window === "undefined") return;
  const id = distinctId();
  if (!id) return;
  void recordProductEvent({ data: { name, properties, distinctId: id } }).catch(() => {});
}

/** Fires once per calendar day: first_visit or return_visit with days since last visit. */
export function trackVisit(): void {
  if (typeof window === "undefined") return;
  const today = new Date().toISOString().slice(0, 10);
  try {
    const previous = localStorage.getItem(VISIT_KEY);
    if (!previous) {
      trackEvent("first_visit");
    } else if (previous !== today) {
      const days = Math.max(0, Math.round((Date.parse(today) - Date.parse(previous)) / 86_400_000));
      trackEvent("return_visit", { days_since_last_visit: days });
    }
    localStorage.setItem(VISIT_KEY, today);
  } catch {
    // Storage may be blocked (private mode); never break rendering for analytics.
  }
}
