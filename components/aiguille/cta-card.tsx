import Link from "next/link";

export function CtaMemoryCard() {
  return (
    <Link
      href="/memories/new"
      className="aiguille-fade-up group relative block break-inside-avoid mb-5 min-h-[280px] overflow-hidden bg-[var(--aiguille-cream)] p-6 outline outline-1 outline-black/[0.06] transition-[outline-color] duration-500 hover:outline-black/12 md:min-h-[320px] md:p-8"
    >
      <p className="font-ticker text-[10px] font-semibold uppercase tracking-[0.28em] text-black/40">
        The greatest victories, forever
      </p>
      <p className="mt-8 font-display text-3xl font-medium leading-[1.1] tracking-tight text-[var(--aiguille-green)] md:text-4xl">
        Share a memory
      </p>
      <p className="mt-4 max-w-[14rem] font-sans text-sm leading-relaxed text-black/50">
        Match, photo, a line about the day — add it to the archive.
      </p>
      <span className="mt-10 inline-flex items-center font-ticker text-[10px] font-semibold uppercase tracking-[0.22em] text-[var(--aiguille-green)] transition-transform duration-300 group-hover:translate-x-0.5">
        New entry →
      </span>
    </Link>
  );
}
