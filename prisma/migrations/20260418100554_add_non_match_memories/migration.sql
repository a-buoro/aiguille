-- CreateEnum
CREATE TYPE "MemoryCategory" AS ENUM ('GAMEDAY', 'STADIUM_TOUR', 'FITNESS');

-- AlterTable
ALTER TABLE "Memory" ADD COLUMN     "category" "MemoryCategory" NOT NULL DEFAULT 'GAMEDAY',
ADD COLUMN     "locationCity" TEXT,
ADD COLUMN     "locationCountry" TEXT,
ADD COLUMN     "locationName" TEXT,
ADD COLUMN     "occurredAt" TIMESTAMP(3),
ADD COLUMN     "subtitle" TEXT,
ADD COLUMN     "title" TEXT,
ALTER COLUMN "matchId" DROP NOT NULL;

-- CreateIndex
CREATE INDEX "Memory_category_idx" ON "Memory"("category");

-- CreateIndex
CREATE INDEX "Memory_occurredAt_idx" ON "Memory"("occurredAt");
