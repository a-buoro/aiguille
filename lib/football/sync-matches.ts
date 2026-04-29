import { createHash } from "node:crypto";

import type { Competition } from "@prisma/client";
import { findHomeClubStadium } from "@/lib/football/club-stadiums";
import { prisma } from "@/lib/prisma";
import type { OpenFootballFile, OpenFootballMatch } from "./openfootball-types";
import {
  championsLeagueUrl,
  fetchOpenFootballJson,
  ligue1Url,
} from "./openfootball-fetch";

export type SyncResult = {
  competition: Competition;
  seasonLabel: string;
  url: string;
  skipped: boolean;
  upserted: number;
  error?: string;
};

function externalKey(
  competition: Competition,
  seasonLabel: string,
  m: OpenFootballMatch,
): string {
  const date = (m.date ?? "").trim();
  const t1 = (m.team1 ?? "").trim();
  const t2 = (m.team2 ?? "").trim();
  const round = (m.round ?? "").trim();
  const raw = `${competition}|${seasonLabel}|${date}|${t1}|${t2}|${round}`;
  return createHash("sha256").update(raw, "utf8").digest("hex");
}

function parsePlayAt(dateStr: string | undefined): Date | null {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
  return new Date(`${dateStr}T12:00:00.000Z`);
}

function scores(m: OpenFootballMatch): { s1: number | null; s2: number | null } {
  const ft = m.score?.ft;
  if (!ft || ft.length < 2) return { s1: null, s2: null };
  const s1 = Number(ft[0]);
  const s2 = Number(ft[1]);
  return {
    s1: Number.isFinite(s1) ? s1 : null,
    s2: Number.isFinite(s2) ? s2 : null,
  };
}

function venueName(m: OpenFootballMatch): string | null {
  const value = m.ground?.trim();
  return value ? value : null;
}

async function upsertSeason(
  competition: Competition,
  seasonLabel: string,
  data: OpenFootballFile,
): Promise<number> {
  const matches = data.matches ?? [];
  let n = 0;
  for (const m of matches) {
    const playAt = parsePlayAt(m.date);
    if (!playAt || !m.team1?.trim() || !m.team2?.trim()) continue;
    const { s1, s2 } = scores(m);
    const homeTeam = m.team1.trim();
    const venue =
      venueName(m) ??
      findHomeClubStadium({
        competition,
        teamName: homeTeam,
      });
    const key = externalKey(competition, seasonLabel, m);
    await prisma.match.upsert({
      where: { externalKey: key },
      create: {
        competition,
        seasonLabel,
        eventKey: data.name ?? null,
        roundTitle: m.round ?? null,
        playAt,
        team1Name: homeTeam,
        team2Name: m.team2.trim(),
        score1: s1,
        score2: s2,
        venue,
        externalKey: key,
      },
      update: {
        seasonLabel,
        eventKey: data.name ?? null,
        roundTitle: m.round ?? null,
        playAt,
        team1Name: homeTeam,
        team2Name: m.team2.trim(),
        score1: s1,
        score2: s2,
        venue,
      },
    });
    n += 1;
  }
  return n;
}

async function syncOneUrl(
  competition: Competition,
  seasonLabel: string,
  url: string,
): Promise<SyncResult> {
  try {
    const json = await fetchOpenFootballJson(url);
    if (!json) {
      return {
        competition,
        seasonLabel,
        url,
        skipped: true,
        upserted: 0,
      };
    }
    const upserted = await upsertSeason(competition, seasonLabel, json);
    return {
      competition,
      seasonLabel,
      url,
      skipped: false,
      upserted,
    };
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    return {
      competition,
      seasonLabel,
      url,
      skipped: false,
      upserted: 0,
      error: message,
    };
  }
}

export async function syncFootballMatches(opts: {
  seasonLabels: string[];
}): Promise<SyncResult[]> {
  const results: SyncResult[] = [];
  for (const seasonLabel of opts.seasonLabels) {
    results.push(
      await syncOneUrl("LIGUE_1", seasonLabel, ligue1Url(seasonLabel)),
    );
    results.push(
      await syncOneUrl(
        "CHAMPIONS_LEAGUE",
        seasonLabel,
        championsLeagueUrl(seasonLabel),
      ),
    );
  }
  return results;
}
