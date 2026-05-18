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

import { FilterMultiSelect } from "./filter-multi-select";

const compactInput =
  "w-full rounded-lg border border-white/[0.08] bg-white/[0.04] px-3 py-2.5 text-[13px] leading-snug text-white backdrop-blur-sm transition-colors focus:border-white/15 focus:bg-white/[0.06] focus:outline-none md:px-2.5 md:py-2";
const inlineListPanel = "max-h-[min(45vh,240px)] max-w-full md:max-h-[min(55vh,280px)]";

type ParamValue = string | null | undefined | string[];

function pushParams(
  router: ReturnType<typeof useRouter>,
  pathname: string,
  sp: URLSearchParams,
  updates: Record<string, ParamValue>,
) {
  const n = new URLSearchParams(sp.toString());
  n.delete("sortMemories");
  for (const [k, v] of Object.entries(updates)) {
    if (v === undefined) continue;
    if (Array.isArray(v)) {
      n.delete(k);
      for (const item of v) {
        if (item) n.append(k, item);
      }
      continue;
    }
    if (v === null || v === "") n.delete(k);
    else n.set(k, v);
  }
  const base = pathname.startsWith("/memories") ? pathname : "/memories";
  const s = n.toString();
  router.replace(s ? `${base}?${s}` : base);
}

type Props = {
  footballTeams: string[];
  stadiums: string[];
  onOpenChange?: (open: boolean) => void;
};

export function SortMemoriesSidebar({ footballTeams, stadiums, onOpenChange }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const [open, setOpen] = useState(false);
  const [availableTeams, setAvailableTeams] = useState(footballTeams);
  const [availableStadiums, setAvailableStadiums] = useState(stadiums);

  const lang = sp.get("lang") === "fr" ? "fr" : "en";
  const teamsSelected = useMemo(() => sp.getAll("team").map(t => t.trim()).filter(Boolean), [sp]);
  const stadiumsSelected = useMemo(
    () => sp.getAll("stadium").map(s => s.trim()).filter(Boolean),
    [sp],
  );
  const sort = sp.get("sort") === "oldest" ? "oldest" : "recent";

  useEffect(() => {
    onOpenChange?.(open);
  }, [open, onOpenChange]);

  const spKey = sp.toString();
  useEffect(() => {
    setAvailableTeams(footballTeams);
  }, [footballTeams]);

  useEffect(() => {
    setAvailableStadiums(stadiums);
  }, [stadiums]);

  useEffect(() => {
    const n = new URLSearchParams(spKey);
    if (n.get("sortMemories") !== "1") return;
    n.delete("sortMemories");
    const base = pathname?.startsWith("/memories") ? pathname : "/memories";
    const s = n.toString();
    router.replace(s ? `${base}?${s}` : base);
  }, [pathname, router, spKey]);

  useEffect(() => {
    const hasMeaningfulFilters =
      teamsSelected.length > 0 ||
      stadiumsSelected.length > 0 ||
      sp.get("q")?.trim() ||
      sp.get("date")?.trim() ||
      sp.get("co")?.trim();
    if (!hasMeaningfulFilters) return;

    const controller = new AbortController();
    const query = spKey ? `?${spKey}` : "";

    fetch(`/api/sidebar-options${query}`, {
      signal: controller.signal,
      cache: "no-store",
    })
      .then(async response => {
        if (!response.ok) throw new Error(`sidebar-options ${response.status}`);
        return response.json() as Promise<{
          footballTeams?: string[];
          stadiums?: string[];
        }>;
      })
      .then(data => {
        setAvailableTeams(data.footballTeams ?? []);
        setAvailableStadiums(data.stadiums ?? []);
      })
      .catch(error => {
        if ((error as Error).name === "AbortError") return;
      });

    return () => controller.abort();
  }, [sp, spKey, stadiumsSelected.length, teamsSelected.length]);

  const push = useCallback(
    (updates: Record<string, ParamValue>) => {
      pushParams(router, pathname ?? "/memories", sp, updates);
    },
    [router, pathname, sp],
  );

  const teamItems = useMemo(() => {
    const set = new Set<string>(availableTeams);
    for (const t of teamsSelected) set.add(t);
    return [...set].sort((a, b) => a.localeCompare(b));
  }, [availableTeams, teamsSelected]);

  const stadiumItems = useMemo(() => {
    const set = new Set<string>(availableStadiums);
    for (const s of stadiumsSelected) set.add(s);
    return [...set].sort((a, b) => a.localeCompare(b));
  }, [availableStadiums, stadiumsSelected]);

  const t = {
    filter: lang === "fr" ? "Trier" : "Sort",
    filterHelp:
      lang === "fr"
        ? "Classe tes souvenirs et affine la liste par equipe ou stade."
        : "Order your memories and narrow the list by team or stadium.",
    team: lang === "fr" ? "Équipe" : "Team",
    stadium: lang === "fr" ? "Stade" : "Stadium",
    teamPh: lang === "fr" ? "Rechercher…" : "Search…",
    stadiumPh: lang === "fr" ? "Rechercher…" : "Search…",
    allTeams: lang === "fr" ? "Toutes les équipes" : "All teams",
    allStadiums: lang === "fr" ? "Tous les stades" : "All stadiums",
    mostRecent: lang === "fr" ? "Plus récent" : "Newest first",
    oldest: lang === "fr" ? "Plus ancien" : "Oldest first",
    empty: lang === "fr" ? "Aucun résultat." : "No matches.",
  };

  return (
    <div className="min-w-0 shrink-0 pt-3 md:pt-4">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="sort-memories-panel"
        id="sort-memories-trigger"
        onClick={() => setOpen(v => !v)}
        className="flex min-h-10 w-full items-center justify-between gap-2 rounded-md py-1.5 text-left text-[10px] font-semibold uppercase tracking-[0.2em] text-white/55 transition-colors hover:text-white/75 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/20 md:min-h-0 md:text-white/45"
      >
        <span>{t.filter}</span>
        <span
          className={`flex h-4 w-4 shrink-0 items-center justify-center text-white/35 transition-transform duration-200 ease-out motion-reduce:transition-none ${
            open ? "rotate-180" : ""
          }`}
          aria-hidden
        >
          <svg width="11" height="11" viewBox="0 0 14 14" fill="none" className="opacity-90">
            <path
              d="M3.5 5.25L7 8.75L10.5 5.25"
              stroke="currentColor"
              strokeWidth="1.25"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
      </button>
      <p className="max-w-[22rem] pr-6 text-[11px] leading-relaxed text-white/38">
        {t.filterHelp}
      </p>

      <div
        id="sort-memories-panel"
        role="region"
        aria-labelledby="sort-memories-trigger"
        className={`grid min-w-0 transition-[grid-template-rows] duration-200 ease-out motion-reduce:transition-none ${
          open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
        }`}
      >
        <div className={`min-h-0 min-w-0 ${open ? "overflow-visible" : "overflow-hidden"}`}>
          <div
            className={`mt-2 min-w-0 space-y-3 border-t border-white/[0.04] pt-3 text-[13px] leading-snug transition-opacity duration-200 motion-reduce:transition-none md:mt-3 md:space-y-4 md:pt-4 ${
              open ? "opacity-100" : "pointer-events-none opacity-0"
            }`}
            inert={!open ? true : undefined}
          >
            <Combobox
              layout="inline"
              items={["recent", "oldest"]}
              value={sort}
              onValueChange={v => push({ sort: v === "recent" ? null : "oldest" })}
            >
              <ComboboxInput
                placeholder=""
                displayValue={sort === "oldest" ? t.oldest : t.mostRecent}
                className={compactInput}
              />
              <ComboboxContent className={inlineListPanel}>
                <ComboboxEmpty className="px-2 py-1.5">{t.empty}</ComboboxEmpty>
                <ComboboxList>
                  {item => (
                    <ComboboxItem key={item} value={item}>
                      {item === "oldest" ? t.oldest : t.mostRecent}
                    </ComboboxItem>
                  )}
                </ComboboxList>
              </ComboboxContent>
            </Combobox>

            <FilterMultiSelect
              sectionLabel={t.team}
              items={teamItems}
              selected={teamsSelected}
              onChange={next => push({ team: next })}
              allLabel={t.allTeams}
              searchPlaceholder={t.teamPh}
              emptyText={t.empty}
            />

            <FilterMultiSelect
              sectionLabel={t.stadium}
              items={stadiumItems}
              selected={stadiumsSelected}
              onChange={next => push({ stadium: next })}
              allLabel={t.allStadiums}
              searchPlaceholder={t.stadiumPh}
              emptyText={t.empty}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
