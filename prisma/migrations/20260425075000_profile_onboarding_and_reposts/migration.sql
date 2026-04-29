-- Add onboarding fields on profile
ALTER TABLE "Profile"
ADD COLUMN "favoriteClub" TEXT,
ADD COLUMN "onboardingCompletedAt" TIMESTAMP(3);

-- Create memory repost table
CREATE TABLE "MemoryRepost" (
  "id" TEXT NOT NULL,
  "profileId" TEXT NOT NULL,
  "memoryId" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "MemoryRepost_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "MemoryRepost_profileId_memoryId_key" ON "MemoryRepost"("profileId", "memoryId");
CREATE INDEX "MemoryRepost_profileId_createdAt_idx" ON "MemoryRepost"("profileId", "createdAt");
CREATE INDEX "MemoryRepost_memoryId_createdAt_idx" ON "MemoryRepost"("memoryId", "createdAt");

ALTER TABLE "MemoryRepost"
ADD CONSTRAINT "MemoryRepost_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "Profile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "MemoryRepost"
ADD CONSTRAINT "MemoryRepost_memoryId_fkey" FOREIGN KEY ("memoryId") REFERENCES "Memory"("id") ON DELETE CASCADE ON UPDATE CASCADE;
