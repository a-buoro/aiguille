-- CreateEnum
CREATE TYPE "MemoryLayoutSize" AS ENUM ('DEFAULT', 'WIDE', 'TALL', 'FEATURED');

-- AlterTable
ALTER TABLE "Memory" ADD COLUMN     "layoutSize" "MemoryLayoutSize";
