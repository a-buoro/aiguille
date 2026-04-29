-- AlterTable
ALTER TABLE "Memory"
ADD COLUMN "feedScore" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN "likeCount" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "viewCount" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "MemoryLike" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "memoryId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "MemoryLike_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MemoryView" (
    "id" TEXT NOT NULL,
    "profileId" TEXT,
    "memoryId" TEXT NOT NULL,
    "viewedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "MemoryView_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProfileFollowedMatch" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "matchId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ProfileFollowedMatch_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "MemoryLike_profileId_memoryId_key" ON "MemoryLike"("profileId", "memoryId");
CREATE INDEX "MemoryLike_memoryId_idx" ON "MemoryLike"("memoryId");
CREATE INDEX "MemoryLike_profileId_idx" ON "MemoryLike"("profileId");
CREATE INDEX "MemoryView_memoryId_idx" ON "MemoryView"("memoryId");
CREATE INDEX "MemoryView_profileId_idx" ON "MemoryView"("profileId");
CREATE UNIQUE INDEX "ProfileFollowedMatch_profileId_matchId_key" ON "ProfileFollowedMatch"("profileId", "matchId");
CREATE INDEX "ProfileFollowedMatch_profileId_idx" ON "ProfileFollowedMatch"("profileId");
CREATE INDEX "ProfileFollowedMatch_matchId_idx" ON "ProfileFollowedMatch"("matchId");
CREATE INDEX "Memory_feedScore_createdAt_idx" ON "Memory"("feedScore", "createdAt");

-- AddForeignKey
ALTER TABLE "MemoryLike" ADD CONSTRAINT "MemoryLike_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "Profile"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "MemoryLike" ADD CONSTRAINT "MemoryLike_memoryId_fkey" FOREIGN KEY ("memoryId") REFERENCES "Memory"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "MemoryView" ADD CONSTRAINT "MemoryView_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "Profile"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "MemoryView" ADD CONSTRAINT "MemoryView_memoryId_fkey" FOREIGN KEY ("memoryId") REFERENCES "Memory"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ProfileFollowedMatch" ADD CONSTRAINT "ProfileFollowedMatch_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "Profile"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ProfileFollowedMatch" ADD CONSTRAINT "ProfileFollowedMatch_matchId_fkey" FOREIGN KEY ("matchId") REFERENCES "Match"("id") ON DELETE CASCADE ON UPDATE CASCADE;
