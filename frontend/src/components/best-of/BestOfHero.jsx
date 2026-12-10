import { motion } from 'framer-motion'
import { ArrowDown } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { trackOutbound } from '@/lib/analytics'
import { SpotifyIcon, AppleIcon } from './icons'

const fade = (delay) => ({
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0 },
  transition: { delay, duration: 0.6, ease: [0.22, 1, 0.36, 1] },
})

export function BestOfHero({ collection }) {
  const { year, title, subheading, byline, artwork, spotify, apple } = collection

  // Apple Music leads (filled button), Spotify sits beside it; either is skipped if its URL is missing
  const listenLinks = [
    { platform: 'apple_music', url: apple?.playlistUrl, label: 'Listen on Apple Music', Icon: AppleIcon },
    { platform: 'spotify', url: spotify?.playlistUrl, label: 'Listen on Spotify', Icon: SpotifyIcon },
  ].filter((link) => link.url)

  const scrollToSelections = () => {
    document.getElementById('selections')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <header className="relative overflow-hidden pt-28 sm:pt-36 pb-14 sm:pb-20">
      {/* Soft wash of the artwork's palette behind the hero, no extra graphics. */}
      <div className="absolute inset-0 -z-10 aurora-soft" aria-hidden="true" />

      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-16">
          <motion.figure {...fade(0.05)} className="mx-auto w-full max-w-[22rem] sm:max-w-md lg:max-w-none lg:mx-0">
            <img
              src={artwork}
              alt={`${title} playlist artwork`}
              width={640}
              height={640}
              fetchPriority="high"
              className="aspect-square w-full rounded-2xl object-cover elev-3 ring-1 ring-white/10"
            />
          </motion.figure>

          <div className="text-center lg:text-left">
            <motion.p {...fade(0.1)} className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">
              Tampa Mixtape &middot; Annual Feature
            </motion.p>

            <motion.h1
              {...fade(0.18)}
              className="mt-4 font-display font-extrabold tracking-[-0.03em] leading-[0.95]"
            >
              <span className="block text-xl sm:text-2xl font-semibold tracking-tight text-muted-foreground">
                Tampa Mixtape:
              </span>
              <span className="mt-2 block text-5xl sm:text-6xl lg:text-7xl">
                Best of <span className="text-gradient">{year}</span>
              </span>
            </motion.h1>

            <motion.p {...fade(0.26)} className="mt-6 text-lg sm:text-xl text-muted-foreground leading-relaxed max-w-xl mx-auto lg:mx-0">
              {subheading}
            </motion.p>

            <motion.div {...fade(0.34)} className="mt-8 flex flex-col sm:flex-row sm:flex-wrap items-center justify-center lg:justify-start gap-3">
              {listenLinks.map(({ platform, url, label, Icon }, i) => (
                <Button key={platform} asChild size="lg" variant={i === 0 ? 'default' : 'outline'} className="w-full sm:w-auto gap-2">
                  <a
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => trackOutbound(platform, { url, feature: 'best_of', year, placement: 'hero' })}
                  >
                    <Icon className="w-5 h-5" />
                    {label}
                  </a>
                </Button>
              ))}
              <Button variant="ghost" size="lg" className="w-full sm:w-auto gap-2" onClick={scrollToSelections}>
                Explore the selections
                <ArrowDown className="w-4 h-4" />
              </Button>
            </motion.div>

            <motion.p {...fade(0.42)} className="mt-8 text-sm text-muted-foreground">
              <span className="text-foreground font-medium">{byline.name}</span>
              <span className="mx-2 text-white/20">/</span>
              {byline.role}
            </motion.p>
          </div>
        </div>
      </div>
    </header>
  )
}
