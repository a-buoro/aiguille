import "dotenv/config";

import { allSeasonLabelsFrom2010, recentSeasonLabels } from "../lib/football/seasons";
import { syncFootballMatches } from "../lib/football/sync-matches";

async function main() {
  const incremental = process.argv.includes("--incremental");
  const seasonLabels = incremental
    ? recentSeasonLabels(3)
    : allSeasonLabelsFrom2010();

  console.error(
    incremental
      ? `Incremental sync: ${seasonLabels.join(", ")}`
      : `Full sync: ${seasonLabels.length} seasons`,
  );

  const results = await syncFootballMatches({ seasonLabels });
  const upserted = results.reduce((a, r) => a + r.upserted, 0);
  const errCount = results.filter(r => r.error).length;

  console.log(JSON.stringify({ upserted, errCount, results }, null, 2));

  if (errCount > 0) {
    process.exitCode = 1;
  }
}

main().catch(e => {
  console.error(e);
  process.exitCode = 1;
});
