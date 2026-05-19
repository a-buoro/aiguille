"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useCallback, useState } from "react";

import { cn } from "@/lib/utils";

import { SortMemoriesSidebar } from "./sort-memories-sidebar";

type Props = {
  footballTeams: string[];
  rugbyTeams: string[];
  stadiums: string[];
};

function SectionHeading({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="mb-3.5 text-[10px] font-bold uppercase tracking-[0.22em] text-white/85 md:mb-4">
      {children}
    </h3>
  );
}

export function AiguilleSidebar({
  footballTeams,
  rugbyTeams: _rugbyTeamsUnused,
  stadiums,
}: Props) {
  void _rugbyTeamsUnused;
  const pathname = usePathname();
  const sp = useSearchParams();
  void pathname;
  void sp;
  const lang = sp.get("lang") === "fr" ? "fr" : "en";
  const teams = sp.getAll("team").map(t => t.trim()).filter(Boolean);
  const stadiumsSel = sp.getAll("stadium").map(s => s.trim()).filter(Boolean);
  const rawOrder = (sp.get("sectionOrder") ?? "").split(",").filter(Boolean);
  const validOrder: Array<"football" | "stadium"> = ["football", "stadium"];
  const sectionOrder = [
    ...rawOrder.filter((v): v is "football" | "stadium" =>
      validOrder.includes(v as "football" | "stadium"),
    ),
    ...validOrder.filter(v => !rawOrder.includes(v)),
  ];

  const [sortPanelOpen, setSortPanelOpen] = useState(false);
  const onSortOpenChange = useCallback((v: boolean) => setSortPanelOpen(v), []);

  const t = {
    team: lang === "fr" ? "<VOS DERNIERS MATCHS FOOT>" : "<YOUR LAST FOOTBALL GAMES>",
    stadiums: lang === "fr" ? "<STADES VISITES>" : "<STADIUMS YOU VISITED>",
    slogan:
      lang === "fr"
        ? "Les plus grandes victoires, pour toujours"
        : "The greatest victories, forever",
  };

  const activeSections = sectionOrder.filter(section => {
    if (section === "football") return teams.length > 0;
    return stadiumsSel.length > 0;
  });

  return (
    <aside className="font-ticker flex w-full shrink-0 flex-col overflow-x-hidden border-b border-white/10 bg-[var(--aiguille-green)] px-4 py-4 sm:px-5 md:sticky md:top-[var(--aiguille-ticker-h)] md:z-20 md:max-h-[calc(100dvh-var(--aiguille-ticker-h))] md:w-[16rem] md:self-start md:overflow-y-auto md:overscroll-y-contain md:border-b-0 md:border-r md:py-7 md:pl-5 md:pr-4 lg:w-[17.5rem]">
      <div className="shrink-0">
        <Link href="/" className="group block">
          <p className="text-[1.45rem] font-bold leading-[0.95] tracking-tight text-white md:text-[1.75rem]">
            L&apos;Aiguille
          </p>
          <p className="mt-1.5 max-w-[24rem] text-[10px] leading-relaxed text-white/70 md:mt-2 md:text-xs">
            <span className="text-white/45">&lt;</span>
            {t.slogan}
            <span className="text-white/45">&gt;</span>
          </p>
        </Link>
        <div
          className="mt-4 h-px w-full bg-gradient-to-r from-transparent via-white/[0.08] to-transparent md:mt-5"
          aria-hidden
        />
      </div>

      <SortMemoriesSidebar
        footballTeams={footballTeams}
        stadiums={stadiums}
        onOpenChange={onSortOpenChange}
      />

      <nav
        className={cn(
          "shrink-0",
          sortPanelOpen ? "mt-4 md:mt-6" : "mt-5 md:mt-12",
        )}
      >
        <div className={cn("hidden md:block", sortPanelOpen ? "space-y-10" : "space-y-16")}>
          {activeSections.map((section, idx) => {
            const title = section === "football" ? t.team : t.stadiums;
            const values = section === "football" ? teams : stadiumsSel;

            return (
              <div
                key={section}
                className={cn(idx > 0 && "border-t border-white/[0.05] pt-9")}
              >
                <SectionHeading>{title}</SectionHeading>
                <ul className="space-y-3 text-sm leading-relaxed text-white/90">
                  {values.map(v => (
                    <li key={v} className="pl-0.5">
                      {v}
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
        {activeSections.length > 0 ? (
          <div className="flex gap-2 overflow-x-auto pb-1 md:hidden">
            {activeSections.flatMap(section => {
              const values = section === "football" ? teams : stadiumsSel;
              return values.map(v => (
                <span
                  key={`${section}-${v}`}
                  className="shrink-0 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-white/65"
                >
                  {v}
                </span>
              ));
            })}
          </div>
        ) : null}
      </nav>
    </aside>
  );
}
