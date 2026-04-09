"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

import { SortMemoriesSidebar } from "./sort-memories-sidebar";
type Props = {
  footballTeams: string[];
  rugbyTeams: string[];
  stadiums: string[];
};

function SectionHeading({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="mt-6 first:mt-0 text-[10px] uppercase tracking-[0.22em] text-white/85 mb-2 font-bold">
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

function moveSection(
  order: Array<"football" | "stadium">,
  section: "football" | "stadium",
  direction: -1 | 1,
) {
  const idx = order.indexOf(section);
  const next = idx + direction;
  if (idx < 0 || next < 0 || next >= order.length) return order;
  const copy = [...order];
  [copy[idx], copy[next]] = [copy[next], copy[idx]];
  return copy;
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
  const selectedTeam = sp.get("team") ?? "";
  const selectedStadium = sp.get("stadium") ?? "";
  const rawOrder = (sp.get("sectionOrder") ?? "").split(",").filter(Boolean);
  const validOrder: Array<"football" | "stadium"> = ["football", "stadium"];
  const sectionOrder = [
    ...rawOrder.filter((v): v is "football" | "stadium" =>
      validOrder.includes(v as "football" | "stadium"),
    ),
    ...validOrder.filter(v => !rawOrder.includes(v)),
  ];

  const t = {
    team: lang === "fr" ? "<VOS DERNIERS MATCHS FOOT>" : "<YOUR LAST FOOTBALL GAMES>",
    stadiums: lang === "fr" ? "<STADES VISITES>" : "<STADIUMS YOU VISITED>",
    about: lang === "fr" ? "A propos" : "About",
    reorder: lang === "fr" ? "Ordre" : "Order",
  };

  const activeSections = sectionOrder.filter(section => {
    if (section === "football") return Boolean(selectedTeam);
    return Boolean(selectedStadium);
  });

  return (
    <aside className="font-ticker w-[min(100%,18rem)] shrink-0 flex flex-col min-h-0 border-r border-white/10 bg-[var(--aiguille-green)] px-5 py-6 md:py-8 md:pl-8 md:pr-6">
      <Link href="/" className="block group">
        <p className="text-[1.65rem] md:text-[2rem] leading-[0.95] text-white tracking-tight font-bold">
          L&apos;Aiguille
        </p>
        <p className="mt-2 text-[11px] md:text-xs text-white/70 leading-relaxed">
          <span className="text-white/45">&lt;</span>
          The greatest victories, forever
          <span className="text-white/45">&gt;</span>
        </p>
      </Link>

      <SortMemoriesSidebar footballTeams={footballTeams} stadiums={stadiums} />

      <nav className="flex-1 overflow-y-auto overscroll-contain pr-1 -mr-1 max-h-[calc(100vh-14rem)] md:max-h-[calc(100vh-12rem)] mt-3">
        {activeSections.map((section, i) => {
          const title = section === "football" ? t.team : t.stadiums;
          const value = section === "football" ? selectedTeam : selectedStadium;
          const upOrder = moveSection(sectionOrder, section, -1).join(",");
          const downOrder = moveSection(sectionOrder, section, 1).join(",");

          return (
            <div key={section}>
              <SectionHeading>{title}</SectionHeading>
              <p className="text-sm text-white/90 leading-snug">{value}</p>
              <div className="mt-1 flex items-center gap-3 text-[10px] uppercase tracking-[0.18em] text-white/55">
                <span>{t.reorder}</span>
                <Link
                  href={buildHref(path, params, "sectionOrder", upOrder)}
                  className={i === 0 ? "pointer-events-none text-white/25" : "hover:text-white"}
                >
                  ↑
                </Link>
                <Link
                  href={buildHref(path, params, "sectionOrder", downOrder)}
                  className={
                    i === activeSections.length - 1
                      ? "pointer-events-none text-white/25"
                      : "hover:text-white"
                  }
                >
                  ↓
                </Link>
              </div>
            </div>
          );
        })}
      </nav>

      <footer className="mt-8 pt-6 border-t border-white/10 flex flex-wrap gap-x-5 gap-y-2 text-[10px] uppercase tracking-[0.2em] text-white/50">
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
        <Link href="/memories/about" className="hover:text-white/90">
          {t.about}
        </Link>
      </footer>
    </aside>
  );
}
