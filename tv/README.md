# Tampa Mixtape TV

A simulated live television broadcast of Tampa Bay music videos, inspired by RetroChristmas.tv.
A vintage set with a working channel dial, volume knob and power switch sits above a
newspaper-style TV Guide. Nothing is hosted here: every channel is a playlist of YouTube
videos played through the YouTube IFrame Player API, and a deterministic clock decides what
is airing so every viewer sees the same thing at the same moment.

## Stack

Vite + React 19 + TypeScript + Tailwind CSS v4. 100% static; deploy the `dist/` folder anywhere
(a `vercel.json` is included).

## How the broadcast works

`src/lib/schedule.ts` sums a channel's video durations and takes
`floor(Date.now() / 1000) % total` to find the video that is airing and how far into it we are.
The player joins in progress, advances to the next video when one ends, and re-syncs to the
clock when the channel changes or the tab becomes visible again.

## Where the lineup comes from

1. `GET ${VITE_API_URL}/api/tv/channels` on the Tampa Mixtape API. Admins curate channels and
   videos in the **TV** tab of the admin dashboard on tampamixtape.com.
2. If the API is unreachable (or `VITE_API_URL` is unset) the bundled `src/data/channels.json`
   is used. The backend's `scripts/seed-tv-channels.js` loads that same file into the database.

Both share one shape:

```json
{ "channels": [ { "number": 2, "name": "Tampa Hip-Hop", "description": "...",
  "videos": [ { "youtubeId": "1cMs3MI9a2M", "title": "Jay Browne — G FRESH", "durationSeconds": 134 } ] } ] }
```

Durations must be accurate; the schedule is computed from them.

## Develop

```bash
cp .env.example .env.local   # set VITE_API_URL (local API or https://tampamixtape-com.onrender.com)
npm install
npm run dev                  # http://localhost:5175
npm test                     # schedule math
npm run build                # type-check + production build
```

Keyboard: ↑/↓ or digits change channel, ←/→ volume, M mute, P power, L room lights.

The room around the set is interactive too: the neon sign toggles the lights, the posters open
tampamixtape.com, the VHS tapes on the shelf tune channels, and the remote on the floor can be
dragged anywhere (it stashes itself on small screens). Motion is framer-motion; the lamp glow
follows the pointer and everything respects `prefers-reduced-motion`.

## Layout

```
src/
  components/TvHardware.tsx   cabinet, bezel, controls; owns the player
  components/YoutubeScreen.tsx picture tube, CRT overlays, unmute prompt
  components/ChannelDial.tsx / VolumeKnob.tsx / PowerButton.tsx
  components/StaticOverlay.tsx scanlines + 300 ms static burst
  components/Room.tsx / NeonSign.tsx / PosterWall.tsx / VhsShelf.tsx / Remote.tsx
  context/TvContext.tsx       shared set state (channel, power, volume, lights)
  components/TvGuide.tsx      print listings; clicking tunes the set
  components/PrintAd.tsx      faux-vintage Tampa Mixtape ads
  hooks/useLiveBroadcast.ts   shared clock + now-playing per channel
  hooks/useYoutubePlayer.ts   YT.Player lifecycle, volume, mute, power
  hooks/useChannels.ts        API lineup with bundled fallback
  lib/youtube.ts              IFrame API loader + chromeless params
  lib/sfx.ts                  Web Audio dial click / static / power sounds
  lib/schedule.ts             deterministic broadcast clock
  data/channels.json          seed lineup (verified embeddable IDs)
```
