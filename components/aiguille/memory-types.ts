export type MemoryCardModel = {
  id: string;
  description: string;
  rating: number;
  profileHandle: string;
  coverUrl: string | null;
  match: {
    team1Name: string;
    team2Name: string;
    score1: number | null;
    score2: number | null;
    playAt: Date;
  };
};
