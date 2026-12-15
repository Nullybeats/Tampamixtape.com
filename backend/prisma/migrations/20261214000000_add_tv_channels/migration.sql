-- Tampa Mixtape TV: curated channels of YouTube videos
CREATE TABLE IF NOT EXISTS "tv_channels" (
    "id" TEXT NOT NULL,
    "number" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "tv_channels_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "tv_channels_number_key" ON "tv_channels"("number");

CREATE TABLE IF NOT EXISTS "tv_videos" (
    "id" TEXT NOT NULL,
    "channelId" TEXT NOT NULL,
    "youtubeId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "durationSeconds" INTEGER NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "tv_videos_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "tv_videos_channelId_idx" ON "tv_videos"("channelId");

ALTER TABLE "tv_videos" ADD CONSTRAINT "tv_videos_channelId_fkey"
  FOREIGN KEY ("channelId") REFERENCES "tv_channels"("id") ON DELETE CASCADE ON UPDATE CASCADE;
