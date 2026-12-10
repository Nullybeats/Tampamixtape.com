import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { trackOutbound } from '@/lib/analytics'
import { SpotifyIcon, AppleIcon } from './icons'

/**
 * Apple Music + Spotify link pair (Apple Music first) for a selection (or the playlist itself).
 *
 * @param {object} props
 * @param {string}  props.spotifyUrl
 * @param {string}  [props.appleUrl]
 * @param {'buttons'|'icons'} [props.variant]  full labelled buttons or compact icon buttons
 * @param {object}  [props.analytics]           extra properties sent with outbound_click
 */
export function StreamingButtons({ spotifyUrl, appleUrl, variant = 'buttons', size = 'sm', className, analytics = {} }) {
  const onClick = (platform, url) => () => trackOutbound(platform, { url, feature: 'best_of', ...analytics })

  if (variant === 'icons') {
    return (
      <div className={cn('flex items-center gap-1.5', className)}>
        {appleUrl && (
          <a
            href={appleUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={onClick('apple_music', appleUrl)}
            aria-label="Listen on Apple Music"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-muted-foreground transition-colors hover:border-white/25 hover:text-foreground"
          >
            <AppleIcon className="w-3.5 h-3.5" />
          </a>
        )}
        {spotifyUrl && (
          <a
            href={spotifyUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={onClick('spotify', spotifyUrl)}
            aria-label="Listen on Spotify"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-muted-foreground transition-colors hover:border-white/25 hover:text-foreground"
          >
            <SpotifyIcon className="w-3.5 h-3.5" />
          </a>
        )}
      </div>
    )
  }

  return (
    <div className={cn('flex flex-wrap items-center gap-2', className)}>
      {appleUrl && (
        <Button asChild size={size} className="gap-2">
          <a href={appleUrl} target="_blank" rel="noopener noreferrer" onClick={onClick('apple_music', appleUrl)}>
            <AppleIcon /> Apple Music
          </a>
        </Button>
      )}
      {spotifyUrl && (
        <Button asChild size={size} variant={appleUrl ? 'outline' : 'default'} className="gap-2">
          <a href={spotifyUrl} target="_blank" rel="noopener noreferrer" onClick={onClick('spotify', spotifyUrl)}>
            <SpotifyIcon /> Spotify
          </a>
        </Button>
      )}
    </div>
  )
}
