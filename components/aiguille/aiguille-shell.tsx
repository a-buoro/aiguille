"use client";

import Link from "next/link";
import { Menu, Plus, X } from "lucide-react";
import { Suspense, useState, type ReactNode } from "react";
import { usePathname, useSearchParams } from "next/navigation";

import { SiteFooter, SiteFooterSkeleton } from "@/components/aiguille/site-footer";

import { GamedayTicker } from "./gameday-ticker";
import { AiguilleSidebar } from "./sidebar";

type Props = {
  footballTeams: string[];
  rugbyTeams: string[];
  stadiums: string[];
  children: ReactNode;
};

function MobileTopBar({
  onMenuOpen,
  lang,
}: {
  onMenuOpen: () => void;
  lang: "fr" | "en";
}) {
  const pathname = usePathname();
  const isNew = pathname === "/memories/new";

  return (
    <header className="md:hidden sticky top-0 z-40 flex h-12 shrink-0 items-center justify-between border-b border-white/10 bg-[var(--aiguille-green)]/95 px-3 backdrop-blur-md">
      <button
        type="button"
        onClick={onMenuOpen}
        aria-label={lang === "fr" ? "Ouvrir le menu" : "Open menu"}
        className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-white/80 transition-colors hover:bg-white/[0.08]"
      >
        <Menu className="h-4 w-4" aria-hidden />
      </button>

      <Link
        href={lang === "fr" ? "/?lang=fr" : "/"}
        className="font-ticker text-[1.15rem] font-bold tracking-tight text-white"
      >
        L&apos;Aiguille
      </Link>

      {!isNew ? (
        <Link
          href={lang === "fr" ? "/memories/new?lang=fr" : "/memories/new"}
          aria-label={lang === "fr" ? "Nouveau souvenir" : "New memory"}
          className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/[0.06] text-white transition-colors hover:bg-white/[0.12]"
        >
          <Plus className="h-4 w-4" strokeWidth={2.5} aria-hidden />
        </Link>
      ) : (
        <div className="h-9 w-9" aria-hidden />
      )}
    </header>
  );
}

function MobileNavOverlay({ onClose }: { onClose: () => void }) {
  return (
    <div
      className="md:hidden fixed inset-0 z-40 bg-black/45 backdrop-blur-[2px]"
      aria-hidden
      onClick={onClose}
    />
  );
}

function ShellInner({
  footballTeams,
  rugbyTeams,
  stadiums,
  children,
}: Props) {
  const searchParams = useSearchParams();
  const lang = searchParams.get("lang") === "fr" ? "fr" : "en";
  const pathname = usePathname();
  const isStandaloneMemoriesPage = pathname === "/memories/sign-in";
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  if (isStandaloneMemoriesPage) {
    return (
      <div className="flex min-h-dvh flex-col bg-[var(--aiguille-green)] text-white">
        {children}
        <Suspense fallback={<SiteFooterSkeleton />}>
          <SiteFooter />
        </Suspense>
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--aiguille-green)] text-white">
      {/* Desktop ticker (hidden on mobile) */}
      <GamedayTicker />

      {/* Mobile top bar */}
      <MobileTopBar onMenuOpen={() => setMobileNavOpen(true)} lang={lang} />

      {/* Mobile drawer overlay */}
      {mobileNavOpen ? <MobileNavOverlay onClose={() => setMobileNavOpen(false)} /> : null}

      <div className="flex flex-1 flex-col md:flex-row">
        {/* Mobile close button inside drawer area */}
        {mobileNavOpen ? (
          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            aria-label={lang === "fr" ? "Fermer le menu" : "Close menu"}
            className="md:hidden fixed left-[min(18rem,80vw)] top-3 z-[60] flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-[#1b3022] text-white/80 shadow-lg"
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        ) : null}

        <AiguilleSidebar
          footballTeams={footballTeams}
          rugbyTeams={rugbyTeams}
          stadiums={stadiums}
          mobileOpen={mobileNavOpen}
          onMobileClose={() => setMobileNavOpen(false)}
        />

        <div className="flex min-w-0 flex-1 flex-col px-4 py-6 sm:px-5 sm:py-8 md:px-12 md:py-12 lg:px-16 lg:py-14">
          {children}
          <Suspense fallback={<SiteFooterSkeleton />}>
            <SiteFooter />
          </Suspense>
        </div>
      </div>
    </div>
  );
}

export function AiguilleShell(props: Props) {
  return (
    <Suspense>
      <ShellInner {...props} />
    </Suspense>
  );
}
