"use client";

import { usePathname } from "next/navigation";

import { GamedayTicker } from "./gameday-ticker";
import { AiguilleSidebar } from "./sidebar";

type Props = {
  footballTeams: string[];
  rugbyTeams: string[];
  stadiums: string[];
  children: React.ReactNode;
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
    return <div className="min-h-screen bg-[var(--aiguille-green)] text-white">{children}</div>;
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
        <div className="flex-1 min-w-0 overflow-y-auto px-4 py-6 sm:px-5 sm:py-8 md:px-12 md:py-12 lg:px-16 lg:py-14">
          {children}
        </div>
      </div>
    </div>
  );
}
