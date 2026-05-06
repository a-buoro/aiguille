"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useCallback, useState } from "react";

import { cn } from "@/lib/utils";

import { SidebarAuth } from "./sidebar-auth";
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

function buildHref(path: string, searchParams: URLSearchParams, key: string, value: string): string {
  const next = new URLSearchParams(searchParams.toString());
  if (value) next.set(key, value);
  else next.delete(key);
  const s = next.toString();
  return s ? `${path}?${s}` : path;
}

export function AiguilleSidebar({
  footballTeams,
  rugbyTeams: _rugbyTeamsUnused,
  stadiums,
}: Props) {
  void _rugbyTeamsUnused;
  const pathname = usePathname();
  const sp = useSearchParams();
  const path = pathname?.startsWith("/memories") ? pathname : "/memories";
  const params = new URLSearchParams(sp.toString());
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
    about: lang === "fr" ? "A propos" : "About",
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
    <aside className="font-ticker flex w-full shrink-0 flex-col overflow-x-hidden border-b border-white/10 bg-[var(--aiguille-green)] px-4 py-4 sm:px-5 md:h-full md:min-h-0 md:w-[20rem] md:overflow-y-auto md:overscroll-y-contain md:border-b-0 md:border-r md:py-8 md:pl-8 md:pr-6 lg:w-[22rem]">
      <div className="shrink-0">
        <Link href="/" className="group block">
          <p className="text-[1.45rem] font-bold leading-[0.95] tracking-tight text-white md:text-[2rem]">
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

      <footer className="mt-4 shrink-0 border-t border-white/[0.06] pt-4 text-[10px] uppercase tracking-[0.18em] text-white/50 md:mt-10 md:pt-8 md:tracking-[0.2em]">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <Link
            href={buildHref(path, params, "lang", "en")}
            className={lang === "en" ? "text-white/95" : "hover:text-white/90"}
          >
            EN
          </Link>
          <Link
            href={buildHref(path, params, "lang", "fr")}
            className={lang === "fr" ? "text-white/95" : "hover:text-white/90"}
          >
            FR
          </Link>
          <Link href={buildHref("/memories/about", params, "lang", lang)} className="hover:text-white/90">
            {t.about}
          </Link>
          <span className="text-white/30" aria-hidden>
            ·
          </span>
          <SidebarAuth />
        </div>
      </footer>
    </aside>
  );
}
