import Link from "next/link";

export function LandingHero() {
  return (
    <main className="min-h-screen bg-[var(--aiguille-green)] text-white">
      <header className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-5 py-5 md:px-10 md:py-6">
        <span className="font-ticker text-[11px] font-semibold uppercase tracking-[0.22em] text-white/90">
          L&apos;Aiguille
        </span>
        <nav
          className="flex items-center gap-8 font-sans text-[11px] font-medium uppercase tracking-[0.2em] text-white/80"
          aria-label="Primary"
        >
          <Link
            href="/memories"
            className="transition-opacity duration-200 hover:opacity-100 hover:text-white"
          >
            Memories
          </Link>
          <Link
            href="/memories/about"
            className="transition-opacity duration-200 hover:opacity-100 hover:text-white"
          >
            About
          </Link>
        </nav>
      </header>

      <section className="relative min-h-screen flex flex-col justify-end pb-14 pt-28 md:pb-20 md:pt-32 px-5 md:px-10 lg:px-14">
        <div
          className="absolute inset-0 bg-[radial-gradient(120%_90%_at_50%_100%,rgba(255,255,255,0.08),transparent_45%),linear-gradient(180deg,#254330_0%,#1d3426_42%,#14251b_100%)]"
          aria-hidden
        />
        <div
          className="absolute inset-0 opacity-70"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px)",
            backgroundSize: "72px 72px",
            maskImage: "linear-gradient(to bottom, transparent 8%, black 28%, black 78%, transparent 100%)",
          }}
          aria-hidden
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#1b3022] via-[#1b3022]/78 to-[#1b3022]/35"
          aria-hidden
        />
        <div className="absolute inset-0 bg-[radial-gradient(80%_60%_at_50%_100%,rgba(0,0,0,0.45),transparent)]" aria-hidden />

        <div className="relative z-10 max-w-4xl">
          <p className="aiguille-fade-up font-ticker text-[11px] font-semibold uppercase tracking-[0.38em] text-white/65 md:text-xs">
            The greatest victories, forever
          </p>
          <h1
            className="aiguille-fade-up mt-5 font-display text-[clamp(3.25rem,11vw,7.5rem)] font-semibold leading-[0.92] tracking-tight text-white"
            style={{ animationDelay: "70ms" }}
          >
            L&apos;Aiguille
          </h1>
          <p
            className="aiguille-fade-up mt-6 max-w-lg font-sans text-base leading-relaxed text-white/78 md:text-lg md:leading-relaxed"
            style={{ animationDelay: "130ms" }}
          >
            A quiet archive for the matches that stay with you — scores, grounds, and the stories behind them.
          </p>
          <div className="aiguille-fade-up mt-10 flex flex-wrap items-center gap-4" style={{ animationDelay: "190ms" }}>
            <Link
              href="/memories"
              className="inline-flex items-center justify-center border border-white/90 bg-white px-6 py-3 font-sans text-xs font-semibold uppercase tracking-[0.2em] text-[var(--aiguille-green)] transition-[transform,background-color,color] duration-300 hover:bg-transparent hover:text-white active:scale-[0.98]"
            >
              Open memories
            </Link>
            <Link
              href="/memories/new"
              className="inline-flex items-center justify-center px-2 py-3 font-sans text-xs font-medium uppercase tracking-[0.18em] text-white/70 underline decoration-white/25 underline-offset-[10px] transition-colors duration-200 hover:text-white hover:decoration-white/50"
            >
              Share one
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
