import type { Poster } from "@/lib/posters";

export interface StatCell {
  value: number;
  label: string;
}

export interface AboutVariantProps {
  posters: Poster[];
  stats: StatCell[];
}

export const exploreTiles = [
  { to: "/", label: "Gallery", description: "Browse the full poster wall." },
  { to: "/constellation", label: "Constellation", description: "Explore the catalog by color." },
  { to: "/saved", label: "Saved", description: "Your pinned posters and collections." },
  { to: "/submit", label: "Submit", description: "Add a poster to the archive." },
] as const;

export const socials = [
  { label: "GitHub", href: "https://github.com/Prathamesh913", external: true },
  { label: "X", href: "https://x.com/Prathamesh913", external: true },
  { label: "Email", href: "mailto:prathameshjadhav913@gmail.com", external: false },
  { label: "Portfolio", href: "https://prathameshdesigns.framer.website/", external: true },
] as const;

export const finePrint =
  "CinePrint is a non-commercial fan project. All poster art belongs to the respective artists/studios. If you are an artist and want your work removed, please contact me and it will be taken down immediately.";

export const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B6B]";

/** Staggered entrance helper: fade+rise with a per-section delay. */
export const rise = (delay: number) =>
  ({
    animationDelay: `${delay}ms`,
    animationFillMode: "backwards",
  }) as React.CSSProperties;
