export type BentoSize = "featured" | "wide" | "tall" | "default";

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
  description: string;
  rating: number;
  profileHandle: string;
  media: MemoryCardMedia[];
  match: {
    team1Name: string;
    team2Name: string;
    score1: number | null;
    score2: number | null;
    playAt: Date;
  };
};
