-- AlterTable
ALTER TABLE "tv_channels" ADD COLUMN "autoShuffle" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "tv_channels" ADD COLUMN "shuffledAt" TIMESTAMP(3);
