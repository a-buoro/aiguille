/** European football season folders in openfootball/football.json, e.g. `2019-20`. */
export function currentSeasonStartYear(now = new Date()): number {
  const y = now.getFullYear();
  const m = now.getMonth();
  return m >= 7 ? y : y - 1;
}

export function seasonLabelFromStartYear(startYear: number): string {
  const endTwo = String(startYear + 1).slice(-2);
  return `${startYear}-${endTwo}`;
}

/** From 2010-11 through the current season (inclusive). */
export function allSeasonLabelsFrom2010(now = new Date()): string[] {
  const end = currentSeasonStartYear(now);
  const labels: string[] = [];
  for (let start = 2010; start <= end; start++) {
    labels.push(seasonLabelFromStartYear(start));
  }
  return labels;
}

/** Recent seasons for weekly incremental sync (current + prior N). */
export function recentSeasonLabels(
  priorCount: number,
  now = new Date(),
): string[] {
  const all = allSeasonLabelsFrom2010(now);
  const take = Math.min(all.length, priorCount + 1);
  return all.slice(-take);
}
