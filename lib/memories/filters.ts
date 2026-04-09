import type { Prisma } from "@prisma/client";

export type MemorySort = "recent" | "oldest";

export type MemoryFilters = {
  q: string;
  team: string;
  stadium: string;
  coUser: string;
  dateMonth: string; // YYYY-MM
  sort: MemorySort;
  lang: "en" | "fr";
  sectionOrder: Array<"football" | "stadium">;
};

function normalize(v: string | undefined): string {
  return (v ?? "").trim();
}

export function parseMemoryFilters(
  params: URLSearchParams | Record<string, string | undefined>,
): MemoryFilters {
  const get = (key: string) =>
    params instanceof URLSearchParams ? params.get(key) ?? undefined : params[key];
  const sort = get("sort") === "oldest" ? "oldest" : "recent";
  const lang = get("lang") === "fr" ? "fr" : "en";
  const rawOrder = normalize(get("sectionOrder"));
  const valid: Array<"football" | "stadium"> = ["football", "stadium"];
  const ordered = rawOrder
    .split(",")
    .map(v => v.trim())
    .filter((v): v is "football" | "stadium" => valid.includes(v as never));
  const sectionOrder = [...ordered, ...valid.filter(v => !ordered.includes(v))];
  return {
    q: normalize(get("q")),
    team: normalize(get("team")),
    stadium: normalize(get("stadium")),
    coUser: normalize(get("co")),
    dateMonth: normalize(get("date")),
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
        { match: { team1Name: { contains: filters.q, mode: "insensitive" } } },
        { match: { team2Name: { contains: filters.q, mode: "insensitive" } } },
      ],
    });
  }

  // team/stadium are shortcut priorities for ordering, not hard filters.

  if (filters.coUser) {
    and.push({
      coUsers: { some: { profile: { handle: filters.coUser } } },
    });
  }

  if (/^\d{4}-\d{2}$/.test(filters.dateMonth)) {
    const [y, m] = filters.dateMonth.split("-").map(Number);
    const start = new Date(Date.UTC(y, m - 1, 1, 0, 0, 0));
    const end = new Date(Date.UTC(y, m, 1, 0, 0, 0));
    and.push({ match: { playAt: { gte: start, lt: end } } });
  }

  return and.length ? { AND: and } : {};
}

export function memoryOrderBy(sort: MemorySort): Prisma.MemoryOrderByWithRelationInput {
  return sort === "oldest" ? { createdAt: "asc" } : { createdAt: "desc" };
}

