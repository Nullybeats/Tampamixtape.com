import { Button } from '@/components/ui/button'
import { trackOutbound } from '@/lib/analytics'
import { SectionHeading } from './Prose'
import { SpotifyIcon, AppleIcon } from './icons'

function appleEmbedUrl(playlistUrl) {
  // https://music.apple.com/us/playlist/... -> https://embed.music.apple.com/us/playlist/...
  return playlistUrl.replace('https://music.apple.com/', 'https://embed.music.apple.com/')
}

export function PlaylistEmbed({ collection, index = 5 }) {
  const { spotify, apple, year, stats } = collection
  const spotifyEmbed = `https://open.spotify.com/embed/playlist/${spotify.playlistId}?utm_source=generator&theme=0`
  const appleEmbed = apple?.playlistUrl ? appleEmbedUrl(apple.playlistUrl) : null
  const outbound = (platform, url) => () => trackOutbound(platform, { url, feature: 'best_of', year, placement: 'playlist' })

  return (
    <section id="playlist" className="mx-auto w-full max-w-5xl px-4 sm:px-6 lg:px-8 py-16 sm:py-24 border-t border-white/[0.06]">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <SectionHeading index={index} eyebrow={`${stats.finalSelections} songs · ${stats.finalRuntime.hours}h ${stats.finalRuntime.minutes}m`} title="The Complete Playlist" />
        <div className="flex flex-wrap gap-2 self-start sm:self-auto">
          {apple?.playlistUrl && (
            <Button asChild size="lg" className="gap-2">
              <a href={apple.playlistUrl} target="_blank" rel="noopener noreferrer" onClick={outbound('apple_music', apple.playlistUrl)}>
                <AppleIcon className="w-5 h-5" />
                Open in Apple Music
              </a>
            </Button>
          )}
          <Button asChild size="lg" variant={apple?.playlistUrl ? 'outline' : 'default'} className="gap-2">
            <a href={spotify.playlistUrl} target="_blank" rel="noopener noreferrer" onClick={outbound('spotify', spotify.playlistUrl)}>
              <SpotifyIcon className="w-5 h-5" />
              Open in Spotify
            </a>
          </Button>
        </div>
      </div>

      <div className={`mt-8 grid gap-6 ${appleEmbed ? 'lg:grid-cols-2' : ''}`}>
        {appleEmbed && (
          <figure className="min-w-0">
            <figcaption className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              <AppleIcon className="w-3.5 h-3.5" /> Apple Music
            </figcaption>
            <div className="overflow-hidden rounded-2xl ring-1 ring-white/10 bg-[#1c1c1e]">
              <iframe
                title={`Tampa Mixtape: Best of ${year} on Apple Music`}
                src={appleEmbed}
                width="100%"
                height="450"
                loading="lazy"
                allow="autoplay *; encrypted-media *; fullscreen *; clipboard-write"
                sandbox="allow-forms allow-popups allow-same-origin allow-scripts allow-storage-access-by-user-activation allow-top-navigation-by-user-activation"
                className="block h-[450px] w-full border-0"
              />
            </div>
          </figure>
        )}
        <figure className="min-w-0">
          <figcaption className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            <SpotifyIcon className="w-3.5 h-3.5" /> Spotify
          </figcaption>
          <div className="overflow-hidden rounded-2xl ring-1 ring-white/10 bg-[#121212]">
            <iframe
              title={`Tampa Mixtape: Best of ${year} on Spotify`}
              src={spotifyEmbed}
              width="100%"
              height="450"
              loading="lazy"
              allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
              className="block h-[450px] w-full border-0"
            />
          </div>
        </figure>
      </div>
    </section>
  )
}
