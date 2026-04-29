const CLUB_GENERIC_TOKENS = new Set([
  "fc",
  "cf",
  "sc",
  "ac",
  "rc",
  "afc",
  "as",
  "ogc",
  "osc",
  "estac",
  "racing",
  "club",
  "olympique",
  "stade",
  "de",
  "des",
  "the",
  "alsace",
]);

const TOKEN_EXPANSIONS: Record<string, string[]> = {
  psg: ["paris", "saint", "germain"],
  sg: ["saint", "germain"],
  asm: ["monaco"],
  losc: ["lille"],
  om: ["marseille"],
  ol: ["lyon"],
  atm: ["atletico", "madrid"],
  bvb: ["dortmund"],
  inter: ["internazionale", "milan"],
};

function stripDiacritics(value: string) {
  return value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "");
}

export function canonicalTeamTokens(value: string): string[] {
  return stripDiacritics(value)
    .replace(/\([^)]*\)/g, " ")
    .replace(/[^a-zA-Z0-9]+/g, " ")
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .flatMap(token => TOKEN_EXPANSIONS[token] ?? [token])
    .filter(token => !CLUB_GENERIC_TOKENS.has(token) && !/^\d+$/.test(token));
}

export function canonicalTeamText(value: string): string {
  return canonicalTeamTokens(value).join(" ");
}

export function longestSearchToken(value: string): string {
  const tokens = canonicalTeamTokens(value);
  return [...tokens].sort((a, b) => b.length - a.length)[0] ?? value.trim();
}

export function matchesTeamVariant(query: string, candidate: string): boolean {
  const queryTokens = canonicalTeamTokens(query);
  const candidateTokens = canonicalTeamTokens(candidate);

  if (queryTokens.length === 0 || candidateTokens.length === 0) return false;

  const queryText = canonicalTeamText(query);
  const candidateText = canonicalTeamText(candidate);
  const queryCompact = queryTokens.join("");
  const candidateCompact = candidateTokens.join("");

  return queryText === candidateText || queryCompact === candidateCompact;
}
