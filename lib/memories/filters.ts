import type { Prisma } from "@prisma/client";

export type MemorySort = "recent" | "oldest";

export type MemoryFilters = {
  q: string;
  /** Match memories where either side is one of these teams (pin / ordering). */
  teams: string[];
  /** Match memories where venue is one of these stadiums. */
  stadiums: string[];
  coUser: string;
  dateMonth: string; // YYYY-MM
  sort: MemorySort;
  lang: "en" | "fr";
  sectionOrder: Array<"football" | "stadium">;
};

function normalize(v: string | undefined): string {
  return (v ?? "").trim();
}

function getParam(
  params: URLSearchParams | Record<string, string | string[] | undefined>,
  key: string,
): string | undefined {
  if (params instanceof URLSearchParams) return params.get(key) ?? undefined;
  const v = params[key];
  if (v == null) return undefined;
  return Array.isArray(v) ? v[0] : v;
}

/** All values for repeated query keys, e.g. `?team=A&team=B`. */
function getAllParam(
  params: URLSearchParams | Record<string, string | string[] | undefined>,
  key: string,
): string[] {
  if (params instanceof URLSearchParams) {
    return [...new Set(params.getAll(key).map(normalize).filter(Boolean))];
  }
  const v = params[key];
  if (v == null) return [];
  if (Array.isArray(v)) return [...new Set(v.map(normalize).filter(Boolean))];
  const s = normalize(v);
  return s ? [s] : [];
}

export function parseMemoryFilters(
  params: URLSearchParams | Record<string, string | string[] | undefined>,
): MemoryFilters {
  const sort = getParam(params, "sort") === "oldest" ? "oldest" : "recent";
  const lang = getParam(params, "lang") === "fr" ? "fr" : "en";
  const rawOrder = normalize(getParam(params, "sectionOrder"));
  const valid: Array<"football" | "stadium"> = ["football", "stadium"];
  const ordered = rawOrder
    .split(",")
    .map(v => v.trim())
    .filter((v): v is "football" | "stadium" => valid.includes(v as never));
  const sectionOrder = [...ordered, ...valid.filter(v => !ordered.includes(v))];

  let teams = getAllParam(params, "team");
  let stadiums = getAllParam(params, "stadium");
  if (teams.length === 0) {
    const legacy = normalize(getParam(params, "team"));
    if (legacy) teams = [legacy];
  }
  if (stadiums.length === 0) {
    const legacy = normalize(getParam(params, "stadium"));
    if (legacy) stadiums = [legacy];
  }

  return {
    q: normalize(getParam(params, "q")),
    teams,
    stadiums,
    coUser: normalize(getParam(params, "co")),
    dateMonth: normalize(getParam(params, "date")),
    sort,
    lang,
    sectionOrder,
  };
}

export function buildMemoryWhere(filters: MemoryFilters): Prisma.MemoryWhereInput {
  const and: Prisma.MemoryWhereInput[] = [];

  if (filters.q) {
    and.push({
      OR: [
        { description: { contains: filters.q, mode: "insensitive" } },
        { title: { contains: filters.q, mode: "insensitive" } },
        { subtitle: { contains: filters.q, mode: "insensitive" } },
        { locationName: { contains: filters.q, mode: "insensitive" } },
        { locationCity: { contains: filters.q, mode: "insensitive" } },
        { locationCountry: { contains: filters.q, mode: "insensitive" } },
        { match: { team1Name: { contains: filters.q, mode: "insensitive" } } },
        { match: { team2Name: { contains: filters.q, mode: "insensitive" } } },
      ],
    });
  }

  if (filters.coUser) {
    and.push({
      coUsers: { some: { profile: { handle: filters.coUser } } },
    });
  }

  if (/^\d{4}-\d{2}$/.test(filters.dateMonth)) {
    const [y, m] = filters.dateMonth.split("-").map(Number);
    const start = new Date(Date.UTC(y, m - 1, 1, 0, 0, 0));
    const end = new Date(Date.UTC(y, m, 1, 0, 0, 0));
    and.push({
      OR: [
        { match: { playAt: { gte: start, lt: end } } },
        { occurredAt: { gte: start, lt: end } },
      ],
    });
  }

  return and.length ? { AND: and } : {};
}

export function memoryOrderBy(sort: MemorySort): Prisma.MemoryOrderByWithRelationInput {
  return sort === "oldest" ? { createdAt: "asc" } : { createdAt: "desc" };
}
