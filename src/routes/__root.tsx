import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import { RotateCw } from "lucide-react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { SITE_TITLE, SITE_DESCRIPTION } from "@/lib/seo";
import { Toaster } from "@/components/ui/sonner";
import { Analytics } from "@vercel/analytics/react";
import { bind } from "cuelume";
import { AuthProvider } from "@/lib/auth";
import { trackVisit } from "@/lib/events";
import { initPostHog } from "@/lib/posthog";
import { CollectionStarterPrompt } from "@/components/CollectionStarterPrompt";
import { PosterLightboxProvider } from "@/lib/poster-lightbox";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#000000] text-[#F5F5F5] px-4">
      <div className="max-w-md w-full text-center">
        <h1 className="text-2xl font-semibold text-[#F5F5F5] font-heading">Page not found</h1>
        <p className="mt-2 text-sm text-white/65">That page doesn’t exist.</p>
        <div className="mt-6 flex justify-center">
          <Link
            to="/"
            className="inline-flex items-center rounded-full bg-[#FF6B6B] px-6 py-2.5 text-sm font-semibold text-[#121212] transition hover:bg-[#FF8585]"
          >
            Home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#000000] text-[#F5F5F5] px-4">
      <div className="max-w-md w-full text-center">
        <h1 className="text-2xl font-semibold text-[#F5F5F5] font-heading">
          Can’t load the gallery
        </h1>
        <p className="mt-2 text-sm text-white/65">Check your connection and try again.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center gap-2 rounded-full bg-[#FF6B6B] px-6 py-2.5 text-sm font-semibold text-[#121212] transition hover:bg-[#FF8585]"
          >
            <RotateCw size={14} />
            Retry
          </button>
          <a
            href="/"
            className="inline-flex items-center rounded-full border border-white/15 bg-white/5 px-6 py-2.5 text-sm font-semibold text-[#F5F5F5] transition hover:bg-white/10"
          >
            Home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { name: "theme-color", content: "#000000" },
      { title: SITE_TITLE },
      {
        name: "description",
        content: SITE_DESCRIPTION,
      },
      { property: "og:title", content: "CinePrint — Alternative Movie & TV Posters Gallery" },
      {
        property: "og:description",
        content: "Curated gallery of custom alternative movie posters and minimalist film art.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      {
        rel: "icon",
        type: "image/x-icon",
        href: "/favicon.ico",
      },
      { rel: "icon", type: "image/png", sizes: "48x48", href: "/favicon-48x48.png" },
      { rel: "apple-touch-icon", sizes: "180x180", href: "/apple-touch-icon.png" },
      { rel: "manifest", href: "/site.webmanifest" },
      { rel: "stylesheet", href: appCss },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Poppins:wght@500;600;700&family=Inter:wght@400;500;600&display=swap",
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta
          name="google-site-verification"
          content="uPz3YzMhSo1cbf5qS_wzNEUL2fEpV_AYp8nE-GB2gDE"
        />
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  useEffect(() => {
    bind();
    initPostHog();
    trackVisit();
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <PosterLightboxProvider>
          {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
          <Outlet />
          <CollectionStarterPrompt />
        </PosterLightboxProvider>
      </AuthProvider>
      <Toaster />
      <Analytics />
    </QueryClientProvider>
  );
}
