import fs from "node:fs/promises";
import path from "node:path";

import type { Competition } from "@prisma/client";
import readXlsxFile from "read-excel-file/node";
import { DOMESTIC_COMPETITION_BY_SOURCE_LEAGUE } from "@/lib/football/competitions";

type ClubStadiumEntry = {
  club: string;
  stadium: string;
  sourceLeague: string;
  countryOrLeague: string | null;
  aliases: string[];
  competitions: Competition[];
};

const OUTPUT_PATH = path.join(process.cwd(), "data", "club-stadiums.json");

const DOMESTIC_COMPETITION_BY_SHEET: Array<{
  prefix: string;
  sourceLeague: string;
  domesticCompetition: Competition | null;
}> = [
  { prefix: "Ligue 1", sourceLeague: "Ligue 1", domesticCompetition: DOMESTIC_COMPETITION_BY_SOURCE_LEAGUE["Ligue 1"] },
  { prefix: "La Liga", sourceLeague: "La Liga", domesticCompetition: DOMESTIC_COMPETITION_BY_SOURCE_LEAGUE["La Liga"] },
  { prefix: "Serie A", sourceLeague: "Serie A", domesticCompetition: DOMESTIC_COMPETITION_BY_SOURCE_LEAGUE["Serie A"] },
  { prefix: "Premier League", sourceLeague: "Premier League", domesticCompetition: DOMESTIC_COMPETITION_BY_SOURCE_LEAGUE["Premier League"] },
  { prefix: "Bundesliga", sourceLeague: "Bundesliga", domesticCompetition: DOMESTIC_COMPETITION_BY_SOURCE_LEAGUE.Bundesliga },
];

function normalizeCell(value: unknown): string {
  return typeof value === "string" ? value.trim() : value == null ? "" : String(value).trim();
}

function parseAliases(raw: string): string[] {
  return [...new Set(raw.split("·").map(part => part.trim()).filter(Boolean))];
}

function parseChampionsLeagueCell(raw: unknown): boolean {
  const value = normalizeCell(raw);
  return Boolean(value) && value !== "—";
}

function parseLeagueSheet(
  rows: unknown[][],
  sourceLeague: string,
  domesticCompetition: Competition | null,
): ClubStadiumEntry[] {
  const entries: ClubStadiumEntry[] = [];

  for (const row of rows.slice(2)) {
    const clubCell = normalizeCell(row[0]);
    const stadium = normalizeCell(row[1]);
    if (!clubCell || !stadium) continue;

    const aliases = parseAliases(clubCell);
    const competitions: Competition[] = [];
    if (domesticCompetition) competitions.push(domesticCompetition);
    if (parseChampionsLeagueCell(row[3])) competitions.push("CHAMPIONS_LEAGUE");

    entries.push({
      club: aliases[0] ?? clubCell,
      stadium,
      sourceLeague,
      countryOrLeague: null,
      aliases,
      competitions,
    });
  }

  return entries;
}

function parseOtherUclSheet(rows: unknown[][]): ClubStadiumEntry[] {
  const entries: ClubStadiumEntry[] = [];
  let currentLeague = "UEFA Champions League";

  for (const row of rows.slice(2)) {
    const first = normalizeCell(row[0]);
    const stadium = normalizeCell(row[1]);
    const countryOrLeague = normalizeCell(row[2]);

    if (first.startsWith("▸")) {
      currentLeague = first.replace(/^▸\s*/, "").trim();
      continue;
    }

    if (!first || !stadium) continue;

    const aliases = parseAliases(first);
    entries.push({
      club: aliases[0] ?? first,
      stadium,
      sourceLeague: currentLeague,
      countryOrLeague: countryOrLeague || null,
      aliases,
      competitions: ["CHAMPIONS_LEAGUE"],
    });
  }

  return entries;
}

async function main() {
  const inputPath = process.argv[2];
  if (!inputPath) {
    throw new Error("Usage: npm run clubs:import -- <path-to-workbook.xlsx>");
  }

  const sheets = await readXlsxFile(inputPath);
  const entries: ClubStadiumEntry[] = [];

  for (const { sheet: sheetName, data: rows } of sheets) {
    if (sheetName === "Résumé") continue;

    if (sheetName.startsWith("Autres clubs UCL")) {
      entries.push(...parseOtherUclSheet(rows));
      continue;
    }

    const mapping = DOMESTIC_COMPETITION_BY_SHEET.find(item =>
      sheetName.startsWith(item.prefix),
    );
    if (!mapping) continue;

    entries.push(
      ...parseLeagueSheet(rows, mapping.sourceLeague, mapping.domesticCompetition),
    );
  }

  const deduped = [...new Map(
    entries.map(entry => [`${entry.club}::${entry.stadium}::${entry.sourceLeague}`, entry]),
  ).values()];

  await fs.mkdir(path.dirname(OUTPUT_PATH), { recursive: true });
  await fs.writeFile(OUTPUT_PATH, `${JSON.stringify(deduped, null, 2)}\n`, "utf8");

  console.log(
    JSON.stringify(
      {
        inputPath,
        outputPath: OUTPUT_PATH,
        entries: deduped.length,
      },
      null,
      2,
    ),
  );
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
