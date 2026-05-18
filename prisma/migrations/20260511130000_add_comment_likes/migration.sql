-- AlterTable
ALTER TABLE "MemoryComment"
ADD COLUMN "likeCount" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "MemoryCommentLike" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "commentId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MemoryCommentLike_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "MemoryCommentLike_profileId_commentId_key" ON "MemoryCommentLike"("profileId", "commentId");

-- CreateIndex
CREATE INDEX "MemoryCommentLike_commentId_idx" ON "MemoryCommentLike"("commentId");

-- CreateIndex
CREATE INDEX "MemoryCommentLike_profileId_idx" ON "MemoryCommentLike"("profileId");

-- AddForeignKey
ALTER TABLE "MemoryCommentLike"
ADD CONSTRAINT "MemoryCommentLike_profileId_fkey"
FOREIGN KEY ("profileId") REFERENCES "Profile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MemoryCommentLike"
ADD CONSTRAINT "MemoryCommentLike_commentId_fkey"
FOREIGN KEY ("commentId") REFERENCES "MemoryComment"("id") ON DELETE CASCADE ON UPDATE CASCADE;
