import type { SupportedCompetition } from "@/lib/football/competitions";

export type BentoSize = "featured" | "wide" | "tall" | "default";
export type MemoryCategoryValue = "GAMEDAY" | "STADIUM_TOUR" | "FITNESS";

export type MemoryCardMedia = {
  id: string;
  url: string | null;
  thumbUrl: string | null;
  smallUrl: string | null;
  mediumUrl: string | null;
  caption: string | null;
};

export type MemoryCardModel = {
  id: string;
  lang?: "en" | "fr";
  description: string;
  rating: number;
  likeCount: number;
  commentCount: number;
  profileHandle: string;
  media: MemoryCardMedia[];
  category: MemoryCategoryValue;
  title: string | null;
  subtitle: string | null;
  occurredAt: Date | null;
  locationName: string | null;
  locationCity: string | null;
  locationCountry: string | null;
  match: {
    competition?: SupportedCompetition;
    seasonLabel?: string;
    team1Name: string;
    team2Name: string;
    score1: number | null;
    score2: number | null;
    playAt: Date;
    venue?: string | null;
    roundTitle?: string | null;
  } | null;
  headline: string;
  metaLabel: string;
};
