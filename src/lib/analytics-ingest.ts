import { createServerFn } from "@tanstack/react-start";

const ALLOWED_EVENTS = new Set([
  "first_visit",
  "return_visit",
  "pin",
  "unpin",
  "create_collection",
  "add_to_collection",
  "remix_collection",
  "login",
  "share",
  "daily_cut_click",
  "starter_prompt_dismiss",
  "starter_prompt_sign_in",
  "starter_collection_click",
]);

export interface ProductEventInput {
  name: string;
  properties?: Record<string, string | number | boolean | null>;
  distinctId?: string;
}

/**
 * Server-side PostHog capture. The browser posts to a plain same-origin server
 * function instead of loading posthog-js or calling /v0/e/, so client-side ad
 * blockers and tracking protection cannot match a PostHog hostname or path.
 */
export const recordProductEvent = createServerFn({ method: "POST" })
  .validator((data: ProductEventInput) => data)
  .handler(async ({ data }) => {
    const token = process.env.POSTHOG_PROJECT_TOKEN ?? process.env.VITE_POSTHOG_KEY;
    if (!token || !ALLOWED_EVENTS.has(data.name) || !data.distinctId) return { ok: false };

    const region = process.env.POSTHOG_REGION === "eu" ? "eu" : "us";
    const host = region === "eu" ? "https://eu.i.posthog.com" : "https://us.i.posthog.com";

    try {
      const response = await fetch(`${host}/v0/e/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          api_key: token,
          batch: [
            {
              event: data.name,
              distinct_id: data.distinctId,
              properties: { ...(data.properties ?? {}), $lib: "web" },
              timestamp: new Date().toISOString(),
            },
          ],
        }),
      });
      return { ok: response.ok };
    } catch (error) {
      console.error("PostHog capture failed:", error);
      return { ok: false };
    }
  });
