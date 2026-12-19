import { createFileRoute, redirect } from "@tanstack/react-router";

/**
 * Trending is temporarily disabled — there isn't enough pin/collection data
 * yet to rank posters as "trending". Keep old shared links working by sending
 * them to /latest. The original page implementation is preserved in
 * src/routes/-trending.tsx for when it comes back.
 */
export const Route = createFileRoute("/trending")({
  beforeLoad: () => {
    throw redirect({ to: "/latest", statusCode: 307, search: true });
  },
});
