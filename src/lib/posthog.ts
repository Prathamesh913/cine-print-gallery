import posthog from "posthog-js";

let initialized = false;

function posthogKey(): string | undefined {
  return import.meta.env.VITE_POSTHOG_KEY as string | undefined;
}

/** Client-only init. No-ops until VITE_POSTHOG_KEY is configured (e.g. local dev). */
export function initPostHog(): void {
  const key = posthogKey();
  if (typeof window === "undefined" || initialized || !key) return;
  initialized = true;
  // Default to the first-party /cp-relay rewrite in vercel.json so ad blockers
  // filtering us.i.posthog.com cannot drop events. VITE_POSTHOG_HOST overrides it.
  const host =
    ((import.meta.env.VITE_POSTHOG_HOST as string | undefined) ?? "").trim() || "/cp-relay";
  const uiHost = host.includes("eu.i.posthog.com")
    ? "https://eu.posthog.com"
    : "https://us.posthog.com";
  posthog.init(key, {
    api_host: host,
    ui_host: uiHost,
    autocapture: false,
    capture_pageview: true,
    capture_pageleave: false,
    persistence: "localStorage",
  });
}

export function captureEvent(
  name: string,
  properties?: Record<string, string | number | boolean | null>,
): void {
  if (!posthogKey() || typeof window === "undefined") return;
  initPostHog();
  posthog.capture(name, properties);
}

export function identifyUser(uid: string): void {
  if (!posthogKey() || typeof window === "undefined") return;
  initPostHog();
  posthog.identify(uid);
}

export function resetUser(): void {
  if (!posthogKey() || typeof window === "undefined") return;
  initPostHog();
  posthog.reset();
}
