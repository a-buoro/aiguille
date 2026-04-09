"use client";

import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/components/ui/combobox";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";

const TEAM_ALL = "__aiguille_all_teams__";
const STADIUM_ALL = "__aiguille_all_stadiums__";

function pushParams(
  router: ReturnType<typeof useRouter>,
  pathname: string,
  sp: URLSearchParams,
  updates: Record<string, string | null | undefined>,
) {
  const n = new URLSearchParams(sp.toString());
  n.delete("sortMemories");
  for (const [k, v] of Object.entries(updates)) {
    if (v === null || v === undefined || v === "") n.delete(k);
    else n.set(k, v);
  }
  const base = pathname.startsWith("/memories") ? pathname : "/memories";
  const s = n.toString();
  router.replace(s ? `${base}?${s}` : base);
}

type Props = {
  footballTeams: string[];
  stadiums: string[];
};

export function SortMemoriesSidebar({ footballTeams, stadiums }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const [open, setOpen] = useState(false);

  const lang = sp.get("lang") === "fr" ? "fr" : "en";
  const team = sp.get("team") ?? "";
  const stadium = sp.get("stadium") ?? "";
  const sort = sp.get("sort") === "oldest" ? "oldest" : "recent";

  const spKey = sp.toString();
  useEffect(() => {
    const n = new URLSearchParams(spKey);
    if (n.get("sortMemories") !== "1") return;
    n.delete("sortMemories");
    const base = pathname?.startsWith("/memories") ? pathname : "/memories";
    const s = n.toString();
    router.replace(s ? `${base}?${s}` : base);
  }, [pathname, router, spKey]);

  const push = useCallback(
    (updates: Record<string, string | null | undefined>) => {
      pushParams(router, pathname ?? "/memories", sp, updates);
    },
    [router, pathname, sp],
  );

  const teamItems = useMemo(() => {
    if (team && !footballTeams.includes(team)) {
      return [TEAM_ALL, team, ...footballTeams];
    }
    return [TEAM_ALL, ...footballTeams];
  }, [footballTeams, team]);

  const stadiumItems = useMemo(() => {
    if (stadium && !stadiums.includes(stadium)) {
      return [STADIUM_ALL, stadium, ...stadiums];
    }
    return [STADIUM_ALL, ...stadiums];
  }, [stadium, stadiums]);

  const t = {
    filter: "SORT MEMORIES",
    sort: lang === "fr" ? "Tri" : "Sort",
    team: lang === "fr" ? "Équipe" : "Team",
    stadium: lang === "fr" ? "Stade" : "Stadium",
    teamPh: lang === "fr" ? "Rechercher une équipe…" : "Search a team…",
    stadiumPh: lang === "fr" ? "Rechercher un stade…" : "Search a stadium…",
    sortPh: lang === "fr" ? "Ordre d’affichage" : "Display order",
    allTeams: lang === "fr" ? "Toutes les équipes" : "All teams",
    allStadiums: lang === "fr" ? "Tous les stades" : "All stadiums",
    mostRecent: lang === "fr" ? "Plus récent d’abord" : "Newest first",
    oldest: lang === "fr" ? "Plus ancien d’abord" : "Oldest first",
    empty: lang === "fr" ? "Aucun résultat." : "No matches.",
    reset: lang === "fr" ? "Réinitialiser les filtres" : "Reset filters",
    hint:
      lang === "fr"
        ? "Affine le fil du souvenir : tri, club, stade."
        : "Refine your feed: order, club, ground.",
  };

  return (
    <div className="mt-8">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="sort-memories-panel"
        id="sort-memories-trigger"
        onClick={() => setOpen(v => !v)}
        className="group flex w-full items-center justify-between gap-3 text-left transition-[opacity] duration-200 hover:opacity-90 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/35 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--aiguille-green)] rounded-sm py-1 -ml-1 pl-1 pr-1"
      >
        <span className="text-[0.65rem] font-bold uppercase tracking-[0.2em] text-white/80 md:text-[11px] md:tracking-[0.24em]">
          {t.filter}
        </span>
        <span
          className={`flex h-6 w-6 shrink-0 items-center justify-center text-white/55 transition-transform duration-300 ease-out motion-reduce:transition-none ${
            open ? "rotate-180" : ""
          }`}
          aria-hidden
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className="opacity-90">
            <path
              d="M3.5 5.25L7 8.75L10.5 5.25"
              stroke="currentColor"
              strokeWidth="1.35"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
      </button>

      <div
        id="sort-memories-panel"
        role="region"
        aria-labelledby="sort-memories-trigger"
        className={`grid transition-[grid-template-rows] duration-300 ease-out motion-reduce:transition-none ${
          open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
        }`}
      >
        <div className="min-h-0 overflow-hidden">
          <div
            className={`space-y-6 border-t border-white/10 pt-5 pb-1 transition-opacity duration-300 ease-out motion-reduce:transition-none ${
              open ? "opacity-100" : "opacity-0 pointer-events-none"
            }`}
            inert={!open ? true : undefined}
          >
            <p className="text-sm leading-snug text-white/55">{t.hint}</p>

            <div className="space-y-2">
              <p className="text-base font-semibold tracking-tight text-white">{t.sort}</p>
              <Combobox
                items={["recent", "oldest"]}
                value={sort}
                onValueChange={v => push({ sort: v === "recent" ? null : "oldest" })}
              >
                <ComboboxInput
                  placeholder={t.sortPh}
                  displayValue={sort === "oldest" ? t.oldest : t.mostRecent}
                />
                <ComboboxContent>
                  <ComboboxEmpty>{t.empty}</ComboboxEmpty>
                  <ComboboxList>
                    {item => (
                      <ComboboxItem key={item} value={item}>
                        {item === "oldest" ? t.oldest : t.mostRecent}
                      </ComboboxItem>
                    )}
                  </ComboboxList>
                </ComboboxContent>
              </Combobox>
            </div>

            <div className="space-y-2">
              <p className="text-base font-semibold tracking-tight text-white">{t.team}</p>
              <Combobox
                items={teamItems}
                value={team || TEAM_ALL}
                onValueChange={v => push({ team: v === TEAM_ALL ? null : v })}
              >
                <ComboboxInput
                  placeholder={t.teamPh}
                  displayValue={team || t.allTeams}
                />
                <ComboboxContent>
                  <ComboboxEmpty>{t.empty}</ComboboxEmpty>
                  <ComboboxList>
                    {item => (
                      <ComboboxItem key={item} value={item}>
                        {item === TEAM_ALL ? t.allTeams : item}
                      </ComboboxItem>
                    )}
                  </ComboboxList>
                </ComboboxContent>
              </Combobox>
            </div>

            <div className="space-y-2">
              <p className="text-base font-semibold tracking-tight text-white">{t.stadium}</p>
              <Combobox
                items={stadiumItems}
                value={stadium || STADIUM_ALL}
                onValueChange={v => push({ stadium: v === STADIUM_ALL ? null : v })}
              >
                <ComboboxInput
                  placeholder={t.stadiumPh}
                  displayValue={stadium || t.allStadiums}
                />
                <ComboboxContent>
                  <ComboboxEmpty>{t.empty}</ComboboxEmpty>
                  <ComboboxList>
                    {item => (
                      <ComboboxItem key={item} value={item}>
                        {item === STADIUM_ALL ? t.allStadiums : item}
                      </ComboboxItem>
                    )}
                  </ComboboxList>
                </ComboboxContent>
              </Combobox>
            </div>

            <button
              type="button"
              onClick={() => push({ team: null, stadium: null, sort: null })}
              className="text-left text-xs font-medium uppercase tracking-[0.14em] text-white/45 underline decoration-white/25 underline-offset-4 transition-colors duration-200 hover:text-white/75 hover:decoration-white/40"
            >
              {t.reset}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
