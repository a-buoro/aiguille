-- CreateEnum
CREATE TYPE "NotificationType" AS ENUM ('LIKE', 'COMMENT', 'FOLLOW');

-- CreateTable
CREATE TABLE "MemoryComment" (
    "id" TEXT NOT NULL,
    "memoryId" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MemoryComment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Notification" (
    "id" TEXT NOT NULL,
    "recipientProfileId" TEXT NOT NULL,
    "actorProfileId" TEXT,
    "type" "NotificationType" NOT NULL,
    "memoryId" TEXT,
    "commentId" TEXT,
    "readAt" TIMESTAMP(3),
    "emailedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Notification_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "MemoryComment_memoryId_createdAt_idx" ON "MemoryComment"("memoryId", "createdAt");

-- CreateIndex
CREATE INDEX "MemoryComment_profileId_createdAt_idx" ON "MemoryComment"("profileId", "createdAt");

-- CreateIndex
CREATE INDEX "Notification_recipientProfileId_createdAt_idx" ON "Notification"("recipientProfileId", "createdAt");

-- CreateIndex
CREATE INDEX "Notification_recipientProfileId_readAt_idx" ON "Notification"("recipientProfileId", "readAt");

-- CreateIndex
CREATE INDEX "Notification_actorProfileId_idx" ON "Notification"("actorProfileId");

-- CreateIndex
CREATE INDEX "Notification_memoryId_idx" ON "Notification"("memoryId");

-- CreateIndex
CREATE INDEX "Notification_commentId_idx" ON "Notification"("commentId");

-- AddForeignKey
ALTER TABLE "MemoryComment" ADD CONSTRAINT "MemoryComment_memoryId_fkey" FOREIGN KEY ("memoryId") REFERENCES "Memory"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MemoryComment" ADD CONSTRAINT "MemoryComment_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "Profile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_recipientProfileId_fkey" FOREIGN KEY ("recipientProfileId") REFERENCES "Profile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_actorProfileId_fkey" FOREIGN KEY ("actorProfileId") REFERENCES "Profile"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_memoryId_fkey" FOREIGN KEY ("memoryId") REFERENCES "Memory"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_commentId_fkey" FOREIGN KEY ("commentId") REFERENCES "MemoryComment"("id") ON DELETE CASCADE ON UPDATE CASCADE;
