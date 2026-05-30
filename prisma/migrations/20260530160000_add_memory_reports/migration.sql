-- CreateEnum
CREATE TYPE "ReportStatus" AS ENUM ('PENDING', 'REVIEWED', 'DISMISSED', 'ACTIONED');

-- CreateTable
CREATE TABLE "MemoryReport" (
    "id" TEXT NOT NULL,
    "memoryId" TEXT NOT NULL,
    "reporterProfileId" TEXT,
    "reason" TEXT NOT NULL,
    "status" "ReportStatus" NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reviewedAt" TIMESTAMP(3),

    CONSTRAINT "MemoryReport_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "MemoryReport_status_createdAt_idx" ON "MemoryReport"("status", "createdAt");

-- CreateIndex
CREATE INDEX "MemoryReport_memoryId_idx" ON "MemoryReport"("memoryId");

-- CreateIndex
CREATE INDEX "MemoryReport_reporterProfileId_idx" ON "MemoryReport"("reporterProfileId");

-- AddForeignKey
ALTER TABLE "MemoryReport"
ADD CONSTRAINT "MemoryReport_memoryId_fkey"
FOREIGN KEY ("memoryId") REFERENCES "Memory"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MemoryReport"
ADD CONSTRAINT "MemoryReport_reporterProfileId_fkey"
FOREIGN KEY ("reporterProfileId") REFERENCES "Profile"("id") ON DELETE SET NULL ON UPDATE CASCADE;
