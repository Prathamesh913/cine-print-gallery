import { Link } from "@tanstack/react-router";
import { PosterImage } from "@/components/PosterImage";
import { rise, type AboutVariantProps } from "./shared";

/**
 * Fixed top shared by every riff variant: the Editorial header (eyebrow,
 * oversized headline, subcopy) followed by the Poster Wall mosaic strip.
 * Only the sections below this component diverge between variants.
 */
export function HeroTop({ posters }: Pick<AboutVariantProps, "posters">) {
  const strip = posters.slice(0, 5);
  return (
    <>
      <section className="page-shell pt-12 sm:pt-16">
        <p
          className="animate-in fade-in slide-in-from-bottom-2 font-mono text-xs uppercase tracking-[0.2em] text-[#FF6B6B] duration-500 ease-[var(--ease-out)]"
          style={rise(0)}
        >
          About CinePrint
        </p>
        <h1 className="mt-4 max-w-5xl font-heading text-5xl font-semibold leading-[1.02] tracking-tight sm:text-6xl lg:text-7xl">
          <span
            className="animate-in fade-in slide-in-from-bottom-3 block duration-500 ease-[var(--ease-out)]"
            style={rise(80)}
          >
            Alternative movie posters,
          </span>
          <span
            className="animate-in fade-in slide-in-from-bottom-3 block duration-500 ease-[var(--ease-out)]"
            style={rise(180)}
          >
            by independent artists.
          </span>
        </h1>
        <p
          className="animate-in fade-in slide-in-from-bottom-2 mt-6 max-w-xl text-base leading-relaxed text-white/65 duration-500 ease-[var(--ease-out)]"
          style={rise(280)}
        >
          CinePrint is a gallery of alternative posters for film and television.
        </p>
      </section>

      {strip.length >= 5 && (
        <section aria-label="From the archive" className="page-shell mt-10 sm:mt-12">
          <div className="group/mosaic grid grid-cols-5 gap-2 sm:gap-3">
            {strip.map((poster, i) => (
              <Link
                key={poster.id}
                to="/poster/$id"
                params={{ id: poster.id }}
                preload="intent"
                aria-label={`${poster.title} (${poster.year}) by ${poster.artist}`}
                className={`block aspect-[2/3] animate-in fade-in overflow-hidden rounded-lg duration-500 ease-[var(--ease-out)] transition-all duration-300 hoverable:group-hover/mosaic:opacity-45 hoverable:hover:!opacity-100 hoverable:hover:-translate-y-1.5 hoverable:hover:shadow-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B6B] ${
                  i % 2 === 1 ? "translate-y-3 sm:translate-y-5" : ""
                }`}
                style={
                  {
                    animationDelay: `${300 + i * 70}ms`,
                    animationFillMode: "backwards",
                  } as React.CSSProperties
                }
              >
                <PosterImage
                  poster={poster}
                  purpose="gallery"
                  loading="lazy"
                  decoding="async"
                  alt=""
                  className="h-full w-full object-cover"
                />
              </Link>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
