-- AlterTable
ALTER TABLE "tv_videos" ADD COLUMN "isHidden" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "tv_premiere" (
    "id" TEXT NOT NULL DEFAULT 'current',
    "youtubeId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "artistName" TEXT,
    "durationSeconds" INTEGER NOT NULL,
    "startsAt" TIMESTAMP(3) NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tv_premiere_pkey" PRIMARY KEY ("id")
);
