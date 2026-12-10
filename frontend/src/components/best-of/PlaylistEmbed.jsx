import { Button } from '@/components/ui/button'
import { trackOutbound } from '@/lib/analytics'
import { SectionHeading } from './Prose'
import { SpotifyIcon } from './icons'

export function PlaylistEmbed({ collection, index = 5 }) {
  const { spotify, year, stats } = collection
  const embedSrc = `https://open.spotify.com/embed/playlist/${spotify.playlistId}?utm_source=generator&theme=0`

  return (
    <section id="playlist" className="mx-auto w-full max-w-5xl px-4 sm:px-6 lg:px-8 py-16 sm:py-24 border-t border-white/[0.06]">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <SectionHeading index={index} eyebrow={`${stats.finalSelections} songs · ${stats.finalRuntime.hours}h ${stats.finalRuntime.minutes}m`} title="The Complete Playlist" />
        <Button asChild size="lg" className="gap-2 self-start sm:self-auto">
          <a
            href={spotify.playlistUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => trackOutbound('spotify', { url: spotify.playlistUrl, feature: 'best_of', year, placement: 'playlist' })}
          >
            <SpotifyIcon className="w-5 h-5" />
            Open in Spotify
          </a>
        </Button>
      </div>

      <div className="mt-8 overflow-hidden rounded-2xl ring-1 ring-white/10 bg-[#121212]">
        <iframe
          title={`Tampa Mixtape: Best of ${year} on Spotify`}
          src={embedSrc}
          width="100%"
          height="500"
          loading="lazy"
          allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
          className="block h-[420px] sm:h-[500px] w-full border-0"
        />
      </div>
    </section>
  )
}
