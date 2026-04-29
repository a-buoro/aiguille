export type OpenFootballScore = {
  ft?: [number, number];
};

export type OpenFootballMatch = {
  round?: string;
  date?: string;
  /** Local kickoff time in Europe/Paris, e.g. `20:45` */
  time?: string;
  team1?: string;
  team2?: string;
  /** Stadium / ground name when provided by the upstream dataset. */
  ground?: string;
  score?: OpenFootballScore;
};

export type OpenFootballFile = {
  name?: string;
  matches?: OpenFootballMatch[];
};
