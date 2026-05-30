import "dotenv/config";

import { prisma } from "../lib/prisma";

/**
 * Destructive: removes every memory (and, via cascade, their media, likes,
 * comments, reposts, views and notifications) plus any orphaned uploaded media
 * so the feed starts empty for the public launch. User accounts and profiles
 * are kept intact.
 *
 * Run with an explicit confirmation flag:
 *   npx tsx scripts/wipe-memories.ts --yes
 */
async function main() {
  if (!process.argv.includes("--yes")) {
    console.error(
      "Refusing to wipe without confirmation. Re-run with --yes to proceed.",
    );
    process.exitCode = 1;
    return;
  }

  const before = {
    memories: await prisma.memory.count(),
    media: await prisma.memoryMedia.count(),
  };

  console.error(
    `About to delete ${before.memories} memories and ${before.media} media rows...`,
  );

  const deletedMemories = await prisma.memory.deleteMany({});
  const deletedMedia = await prisma.memoryMedia.deleteMany({});

  console.log(
    JSON.stringify(
      {
        deletedMemories: deletedMemories.count,
        deletedOrphanMedia: deletedMedia.count,
        remainingMemories: await prisma.memory.count(),
        remainingMedia: await prisma.memoryMedia.count(),
      },
      null,
      2,
    ),
  );
}

main()
  .catch(e => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
