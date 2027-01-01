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
  const host =
    ((import.meta.env.VITE_POSTHOG_HOST as string | undefined) ?? "").trim() ||
    "https://us.i.posthog.com";
  posthog.init(key, {
    api_host: host,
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
