import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { FolderPlus } from "lucide-react";

interface Props {
  icon?: LucideIcon;
  title: string;
  body?: string;
  children?: ReactNode;
}

/**
 * Promoted "Frame" empty state — an empty folder frame anchors the message.
 */
export function EmptyStateFrame({ icon: Icon = FolderPlus, title, body, children }: Props) {
  return (
    <div className="flex w-full min-h-[50vh] items-center justify-center py-16">
      <div className="flex w-full max-w-3xl flex-col items-center gap-10 animate-in fade-in slide-in-from-bottom-2 duration-300 ease-[var(--ease-out)] md:flex-row md:items-center md:gap-14">
        <div className="relative shrink-0" aria-hidden="true">
          <div className="relative h-[200px] w-[160px] rounded-md border border-white/15 bg-white/[0.02] p-3 sm:h-[240px] sm:w-[192px]">
            <div className="flex h-full w-full flex-col items-center justify-center rounded-[2px] border border-dashed border-white/15 bg-black/40">
              <Icon size={36} className="text-white/20" />
              <p className="mt-4 font-mono text-[10px] uppercase tracking-[0.2em] text-white/25">
                Empty
              </p>
            </div>
            <span className="absolute left-1.5 top-1.5 h-2 w-2 border-l border-t border-white/25" />
            <span className="absolute right-1.5 top-1.5 h-2 w-2 border-r border-t border-white/25" />
            <span className="absolute bottom-1.5 left-1.5 h-2 w-2 border-b border-l border-white/25" />
            <span className="absolute bottom-1.5 right-1.5 h-2 w-2 border-b border-r border-white/25" />
          </div>
          <div className="absolute -bottom-3 left-6 right-6 h-6 rounded-[100%] bg-black/60 blur-xl" />
        </div>

        <div className="max-w-md text-center md:text-left">
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-white/40">
            No collections
          </p>
          <h2 className="mt-3 font-heading text-2xl font-semibold tracking-tight text-[#F5F5F5] sm:text-3xl">
            {title}
          </h2>
          {body && <p className="mt-3 text-sm leading-relaxed text-white/60">{body}</p>}
          {children && (
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3 md:justify-start">
              {children}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
