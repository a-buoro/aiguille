-- CreateTable
CREATE TABLE "Follow" (
    "id" TEXT NOT NULL,
    "followerProfileId" TEXT NOT NULL,
    "followingProfileId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Follow_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Follow_followerProfileId_followingProfileId_key" ON "Follow"("followerProfileId", "followingProfileId");

-- CreateIndex
CREATE INDEX "Follow_followerProfileId_createdAt_idx" ON "Follow"("followerProfileId", "createdAt");

-- CreateIndex
CREATE INDEX "Follow_followingProfileId_createdAt_idx" ON "Follow"("followingProfileId", "createdAt");

-- AddForeignKey
ALTER TABLE "Follow" ADD CONSTRAINT "Follow_followerProfileId_fkey" FOREIGN KEY ("followerProfileId") REFERENCES "Profile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Follow" ADD CONSTRAINT "Follow_followingProfileId_fkey" FOREIGN KEY ("followingProfileId") REFERENCES "Profile"("id") ON DELETE CASCADE ON UPDATE CASCADE;
