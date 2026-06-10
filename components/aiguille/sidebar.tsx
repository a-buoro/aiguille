"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useState } from "react";

import { cn } from "@/lib/utils";

import { SortMemoriesSidebar } from "./sort-memories-sidebar";

type Props = {
  footballTeams: string[];
  rugbyTeams: string[];
  stadiums: string[];
  mobileOpen?: boolean;
  onMobileClose?: () => void;
};

export function AiguilleSidebar({
  footballTeams,
  stadiums,
  mobileOpen = false,
  onMobileClose,
}: Props) {
  const sp = useSearchParams();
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
    lastGames: lang === "fr" ? "Derniers matchs" : "Last football games",
    visitedStadiums: lang === "fr" ? "Stades visités" : "Stadiums visited",
    slogan:
      lang === "fr"
        ? "Les plus grandes victoires, pour toujours"
        : "The greatest victories, forever",
    activeFilters: lang === "fr" ? "Filtres actifs" : "Active filters",
  };

  const activeSections = sectionOrder.filter(section => {
    if (section === "football") return teams.length > 0;
    return stadiumsSel.length > 0;
  });

  return (
    <>
      {/* Desktop sidebar */}
      <aside className={cn(
        "font-ticker hidden md:flex flex-col overflow-x-hidden border-r border-white/10 bg-[var(--aiguille-green)]",
        "md:sticky md:top-[var(--aiguille-ticker-h)] md:z-20 md:max-h-[calc(100dvh-var(--aiguille-ticker-h))]",
        "md:w-[16rem] md:self-start md:overflow-y-auto md:overscroll-y-contain",
        "md:py-7 md:pl-5 md:pr-4 lg:w-[17.5rem]",
      )}>
        <DesktopSidebarContent
          footballTeams={footballTeams}
          stadiums={stadiums}
          lang={lang}
          teams={teams}
          stadiumsSel={stadiumsSel}
          activeSections={activeSections}
          sortPanelOpen={sortPanelOpen}
          onSortOpenChange={onSortOpenChange}
          t={t}
        />
      </aside>

      {/* Mobile drawer */}
      <aside
        className={cn(
          "md:hidden font-ticker fixed inset-y-0 left-0 z-50 flex w-[min(18rem,80vw)] flex-col overflow-y-auto overscroll-contain",
          "bg-[#162a1d] border-r border-white/10 shadow-[4px_0_32px_rgba(0,0,0,0.4)]",
          "transition-transform duration-300 ease-in-out motion-reduce:transition-none",
          mobileOpen ? "translate-x-0" : "-translate-x-full",
        )}
        aria-hidden={!mobileOpen}
        inert={!mobileOpen ? true : undefined}
      >
        <div className="flex min-h-0 flex-1 flex-col px-5 py-6">
          <Link href={lang === "fr" ? "/?lang=fr" : "/"} onClick={onMobileClose} className="group block">
            <p className="text-[1.45rem] font-bold leading-[0.95] tracking-tight text-white">
              L&apos;Aiguille
            </p>
            <p className="mt-1.5 text-[10px] leading-relaxed text-white/55">
              <span className="text-white/30">&lt;</span>
              {t.slogan}
              <span className="text-white/30">&gt;</span>
            </p>
          </Link>

          <div className="mt-4 h-px bg-gradient-to-r from-transparent via-white/[0.08] to-transparent" aria-hidden />

          <SortMemoriesSidebar
            footballTeams={footballTeams}
            stadiums={stadiums}
            onOpenChange={onSortOpenChange}
          />

          {activeSections.length > 0 ? (
            <nav className="mt-6 space-y-6">
              {activeSections.map((section, idx) => {
                const title = section === "football" ? t.lastGames : t.visitedStadiums;
                const values = section === "football" ? teams : stadiumsSel;
                return (
                  <div key={section} className={cn(idx > 0 && "border-t border-white/[0.05] pt-5")}>
                    <h3 className="mb-3 text-[10px] font-bold uppercase tracking-[0.22em] text-white/65">
                      {title}
                    </h3>
                    <ul className="space-y-2.5 text-sm leading-relaxed text-white/85">
                      {values.map(v => (
                        <li key={v} className="pl-0.5">{v}</li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </nav>
          ) : null}
        </div>
      </aside>
    </>
  );
}

function DesktopSidebarContent({
  footballTeams,
  stadiums,
  lang,
  teams,
  stadiumsSel,
  activeSections,
  sortPanelOpen,
  onSortOpenChange,
  t,
}: {
  footballTeams: string[];
  stadiums: string[];
  lang: "fr" | "en";
  teams: string[];
  stadiumsSel: string[];
  activeSections: Array<"football" | "stadium">;
  sortPanelOpen: boolean;
  onSortOpenChange: (v: boolean) => void;
  t: { lastGames: string; visitedStadiums: string; slogan: string; activeFilters: string };
}) {
  return (
    <div className="shrink-0 flex flex-col gap-0">
      <div className="shrink-0">
        <Link href={lang === "fr" ? "/?lang=fr" : "/"} className="group block">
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
        <div className={cn("space-y-10", sortPanelOpen ? "" : "md:space-y-16")}>
          {activeSections.map((section, idx) => {
            const title = section === "football" ? t.lastGames : t.visitedStadiums;
            const values = section === "football" ? teams : stadiumsSel;
            return (
              <div
                key={section}
                className={cn(idx > 0 && "border-t border-white/[0.05] pt-9")}
              >
                <h3 className="mb-3.5 text-[10px] font-bold uppercase tracking-[0.22em] text-white/85 md:mb-4">
                  {title}
                </h3>
                <ul className="space-y-3 text-sm leading-relaxed text-white/90">
                  {values.map(v => (
                    <li key={v} className="pl-0.5">{v}</li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
