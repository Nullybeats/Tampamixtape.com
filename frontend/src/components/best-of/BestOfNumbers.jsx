import { AnimatedNumber } from '@/components/ui/animated-number'
import { Prose, SectionHeading } from './Prose'

function Duration({ hours, minutes }) {
  return (
    <>
      <AnimatedNumber value={hours} format={false} />
      <span className="text-base sm:text-lg font-semibold text-muted-foreground">h</span>{' '}
      <AnimatedNumber value={minutes} format={false} />
      <span className="text-base sm:text-lg font-semibold text-muted-foreground">m</span>
    </>
  )
}

function Stat({ label, children, accent = false }) {
  return (
    <div className="flex flex-col gap-1 px-4 py-5 sm:px-5 sm:py-6">
      <span className={`font-display text-2xl sm:text-3xl font-bold tracking-tight tabular-nums ${accent ? 'text-primary' : ''}`}>
        {children}
      </span>
      <span className="text-[11px] sm:text-xs uppercase tracking-wider text-muted-foreground">{label}</span>
    </div>
  )
}

/** 2026 by the Numbers: stat grid, curation funnel, and the editorial's own copy for the section. */
export function BestOfNumbers({ collection, index = 1 }) {
  const { stats, funnel, editorial, year } = collection
  const max = funnel[0].value

  return (
    <section id="numbers" className="mx-auto w-full max-w-5xl px-4 sm:px-6 lg:px-8 py-16 sm:py-24" aria-labelledby="numbers-heading">
      <SectionHeading id="numbers-heading" index={index} eyebrow="The process" title={editorial.numbers.heading} />

      {/* Considered */}
      <p className="mt-10 text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">Considered</p>
      <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 overflow-hidden rounded-2xl border border-white/[0.06] bg-card/40 divide-x divide-y lg:divide-y-0 divide-white/[0.06]">
        <Stat label="Songs"><AnimatedNumber value={stats.songsConsidered} format={false} /></Stat>
        <Stat label="Artists"><AnimatedNumber value={stats.artistsConsidered} format={false} /></Stat>
        <Stat label="Releases"><AnimatedNumber value={stats.releases} format={false} /></Stat>
        <Stat label="Singles"><AnimatedNumber value={stats.singles} format={false} /></Stat>
        <Stat label="Albums"><AnimatedNumber value={stats.albums} format={false} /></Stat>
        <Stat label="Of music"><Duration {...stats.hoursConsidered} /></Stat>
      </div>

      {/* Selected */}
      <p className="mt-8 text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">Selected</p>
      <div className="mt-3 grid grid-cols-2 sm:grid-cols-5 overflow-hidden rounded-2xl border border-white/[0.06] bg-card/40 divide-x divide-y sm:divide-y-0 divide-white/[0.06]">
        <Stat label="Songs eliminated"><AnimatedNumber value={stats.songsEliminated} format={false} /></Stat>
        <Stat label="Elimination rate">
          {stats.eliminationRate.toFixed(2)}<span className="text-base sm:text-lg font-semibold text-muted-foreground">%</span>
        </Stat>
        <Stat label="Final selections" accent><AnimatedNumber value={stats.finalSelections} format={false} /></Stat>
        <Stat label="Primary artists" accent><AnimatedNumber value={stats.featuredArtists} format={false} /></Stat>
        <Stat label="Of music"><Duration {...stats.finalRuntime} /></Stat>
      </div>

      {/* Funnel */}
      <figure className="mt-12">
        <figcaption className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
          From {stats.songsConsidered.toLocaleString()} to {stats.finalSelections}
        </figcaption>
        <ol className="mt-4 space-y-3" aria-label={`Curation rounds for ${year}`}>
          {funnel.map((step, i) => {
            // Square-root scale keeps the small final rounds legible next to 1,947.
            const pct = Math.max(6, Math.round(Math.sqrt(step.value / max) * 100))
            const last = i === funnel.length - 1
            return (
              <li key={step.label} className="grid grid-cols-[4.5rem_1fr] sm:grid-cols-[5.5rem_1fr] items-center gap-3 sm:gap-4">
                <span className={`font-display text-lg sm:text-xl font-bold tabular-nums text-right ${last ? 'text-primary' : ''}`}>
                  {step.value.toLocaleString()}
                </span>
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`h-2.5 rounded-full ${last ? 'bg-primary' : 'bg-white/15'}`}
                    style={{ width: `${pct}%` }}
                    aria-hidden="true"
                  />
                  <span className="text-xs sm:text-sm text-muted-foreground whitespace-nowrap">{step.label}</span>
                </div>
              </li>
            )
          })}
        </ol>
      </figure>

      <Prose paragraphs={editorial.numbers.paragraphs} className="mt-12 max-w-2xl" />
    </section>
  )
}
