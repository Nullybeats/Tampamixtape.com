export interface Video {
  youtubeId: string
  title: string
  durationSeconds: number
  /** Tampa Mixtape profile slug of the artist, when the API could match one. */
  artistSlug?: string
}

export interface Channel {
  number: number
  name: string
  description: string
  /** Optional ~8 character label for the listings grid; derived from `name` when absent. */
  shortName?: string
  /** Broadcast clock origin in ms. Default 0 (the Unix epoch); a premiere channel starts at its air time. */
  epochMs?: number
  videos: Video[]
}

/** A scheduled premiere every set tunes to while it airs. */
export interface Premiere {
  youtubeId: string
  title: string
  artistName: string | null
  durationSeconds: number
  startsAtMs: number
  endsAtMs: number
}

export interface ChannelLineup {
  channels: Channel[]
}

/** What a channel is airing at a given instant. */
export interface NowPlaying {
  channel: Channel
  current: Video
  index: number
  /** Seconds into `current` at the instant of computation. */
  startSeconds: number
  remainingSeconds: number
  next: Video
  /** Local wall-clock time at which `next` begins. */
  nextAirsAt: Date
}
