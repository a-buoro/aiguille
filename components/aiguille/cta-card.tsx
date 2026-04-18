import Link from "next/link";

import { cn } from "@/lib/utils";

export function CtaMemoryCard({ className }: { className?: string }) {
  return (
    <Link
      href="/memories/new"
      className={cn(
        "aiguille-fade-up group relative flex min-h-0 flex-col justify-center gap-2 overflow-hidden rounded-2xl bg-[var(--aiguille-cream)] px-4 py-3 outline outline-1 outline-black/[0.06] transition-[outline-color,transform] duration-300 hover:outline-black/12 md:rounded-2xl md:px-4 md:py-3.5",
        className,
      )}
    >
      <p className="font-display text-lg font-semibold leading-tight tracking-tight text-[var(--aiguille-green)] md:text-xl">
        Share a memory
      </p>
      <p className="font-sans text-[11px] leading-snug text-black/45 line-clamp-2">
        Add a match, a photo, one line about the day.
      </p>
      <span className="font-ticker text-[9px] font-semibold uppercase tracking-[0.2em] text-[var(--aiguille-green)]/80 transition-transform duration-200 group-hover:translate-x-0.5">
        New →
      </span>
    </Link>
  );
}
