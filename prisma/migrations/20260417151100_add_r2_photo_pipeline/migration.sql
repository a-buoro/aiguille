-- CreateEnum
CREATE TYPE "PhotoStatus" AS ENUM ('PROCESSING', 'READY', 'ERROR');

-- CreateEnum
CREATE TYPE "JobStatus" AS ENUM ('PENDING', 'RUNNING', 'DONE', 'FAILED');

-- DropIndex
DROP INDEX "MemoryMedia_memoryId_idx";

-- AlterTable
ALTER TABLE "MemoryMedia" ADD COLUMN     "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "error" TEXT,
ADD COLUMN     "height" INTEGER,
ADD COLUMN     "mediumUrl" TEXT,
ADD COLUMN     "mimeType" TEXT,
ADD COLUMN     "originalKey" TEXT NOT NULL,
ADD COLUMN     "profileId" TEXT NOT NULL,
ADD COLUMN     "sizeBytes" INTEGER,
ADD COLUMN     "smallUrl" TEXT,
ADD COLUMN     "status" "PhotoStatus" NOT NULL DEFAULT 'PROCESSING',
ADD COLUMN     "thumbUrl" TEXT,
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL,
ADD COLUMN     "width" INTEGER,
ALTER COLUMN "memoryId" DROP NOT NULL,
ALTER COLUMN "url" DROP NOT NULL,
ALTER COLUMN "kind" SET DEFAULT 'image';

-- CreateTable
CREATE TABLE "ImageJob" (
    "id" TEXT NOT NULL,
    "memoryMediaId" TEXT NOT NULL,
    "status" "JobStatus" NOT NULL DEFAULT 'PENDING',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "error" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "processedAt" TIMESTAMP(3),

    CONSTRAINT "ImageJob_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ImageJob_memoryMediaId_key" ON "ImageJob"("memoryMediaId");

-- CreateIndex
CREATE INDEX "ImageJob_status_createdAt_idx" ON "ImageJob"("status", "createdAt");

-- CreateIndex
CREATE INDEX "MemoryMedia_memoryId_sortOrder_idx" ON "MemoryMedia"("memoryId", "sortOrder");

-- CreateIndex
CREATE INDEX "MemoryMedia_profileId_idx" ON "MemoryMedia"("profileId");

-- CreateIndex
CREATE INDEX "MemoryMedia_status_idx" ON "MemoryMedia"("status");

-- AddForeignKey
ALTER TABLE "MemoryMedia" ADD CONSTRAINT "MemoryMedia_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "Profile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ImageJob" ADD CONSTRAINT "ImageJob_memoryMediaId_fkey" FOREIGN KEY ("memoryMediaId") REFERENCES "MemoryMedia"("id") ON DELETE CASCADE ON UPDATE CASCADE;

