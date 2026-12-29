import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { SearchX } from "lucide-react";

interface Props {
  icon?: LucideIcon;
  title: string;
  body?: string;
  children?: ReactNode;
}

/**
 * Promoted "Spotlight" empty state — the empty frame is the hero.
 * Drop-in replacement for the shared EmptyState card.
 */
export function EmptyStateSpotlight({ icon: Icon = SearchX, title, body, children }: Props) {
  return (
    <div className="flex w-full min-h-[50vh] flex-col items-center justify-center py-16 animate-in fade-in slide-in-from-bottom-2 duration-300 ease-[var(--ease-out)]">
      <div className="flex w-full max-w-xl flex-col items-center text-center">
        <div className="relative" aria-hidden="true">
          <div className="relative h-[300px] w-[204px] rounded-sm border border-white/20 bg-white/[0.02] p-4 sm:h-[340px] sm:w-[230px]">
            <div className="flex h-full w-full flex-col items-center justify-center rounded-[2px] border border-dashed border-white/15 bg-black/40">
              <Icon size={32} className="text-white/25" />
              <p className="mt-5 font-mono text-[11px] uppercase tracking-[0.24em] text-white/25">
                No match
              </p>
            </div>
            <span className="absolute left-2 top-2 h-3 w-3 border-l border-t border-white/30" />
            <span className="absolute right-2 top-2 h-3 w-3 border-r border-t border-white/30" />
            <span className="absolute bottom-2 left-2 h-3 w-3 border-b border-l border-white/30" />
            <span className="absolute bottom-2 right-2 h-3 w-3 border-b border-r border-white/30" />
          </div>
          <div className="absolute -bottom-4 left-10 right-10 h-8 rounded-[100%] bg-black/60 blur-2xl" />
        </div>

        <h2 className="mt-10 font-heading text-2xl font-semibold tracking-tight text-[#F5F5F5] sm:text-3xl">
          {title}
        </h2>
        {body && <p className="mt-3 max-w-sm text-sm leading-relaxed text-white/60">{body}</p>}
        {children && (
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">{children}</div>
        )}
      </div>
    </div>
  );
}
