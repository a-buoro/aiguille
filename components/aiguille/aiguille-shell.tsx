"use client";

import { Suspense, type ReactNode } from "react";
import { usePathname } from "next/navigation";

import { SiteFooter, SiteFooterSkeleton } from "@/components/aiguille/site-footer";

import { GamedayTicker } from "./gameday-ticker";
import { AiguilleSidebar } from "./sidebar";

type Props = {
  footballTeams: string[];
  rugbyTeams: string[];
  stadiums: string[];
  children: ReactNode;
};

export function AiguilleShell({
  footballTeams,
  rugbyTeams,
  stadiums,
  children,
}: Props) {
  const pathname = usePathname();
  const isStandaloneMemoriesPage = pathname === "/memories/sign-in";

  if (isStandaloneMemoriesPage) {
    return (
      <div className="flex min-h-screen flex-col bg-[var(--aiguille-green)] text-white">
        {children}
        <Suspense fallback={<SiteFooterSkeleton />}>
          <SiteFooter />
        </Suspense>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[var(--aiguille-green)] text-white">
      <GamedayTicker />
      <div className="flex flex-1 min-h-0 flex-col md:flex-row">
        <AiguilleSidebar
          footballTeams={footballTeams}
          rugbyTeams={rugbyTeams}
          stadiums={stadiums}
        />
        <div className="flex min-h-0 flex-1 min-w-0 flex-col overflow-y-auto px-4 py-6 sm:px-5 sm:py-8 md:px-12 md:py-12 lg:px-16 lg:py-14">
          {children}
          <Suspense fallback={<SiteFooterSkeleton />}>
            <SiteFooter />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
