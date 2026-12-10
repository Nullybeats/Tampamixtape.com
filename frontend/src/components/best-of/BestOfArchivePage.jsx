import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'
import { Footer } from '@/components/landing/Footer'
import { bestOfCollections, SITE_URL } from '@/data/best-of'
import { SectionHeading } from './Prose'

/**
 * /best-of — the permanent archive of annual collections. New years are added to
 * src/data/best-of/index.js and appear here automatically.
 */
export function BestOfArchivePage() {
  const jsonLd = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: 'Tampa Mixtape: Best of',
      url: `${SITE_URL}/best-of`,
      hasPart: bestOfCollections.map((c) => ({ '@type': 'Article', headline: c.title, url: `${SITE_URL}${c.path}`, datePublished: c.publishedAt })),
    }),
    []
  )

  useDocumentMeta({
    title: 'Best of | Tampa Mixtape',
    description:
      "Tampa Mixtape's annual Best of collections: a permanent archive of the songs and artists that defined each year in Tampa Bay music.",
    image: `${SITE_URL}${bestOfCollections[0].shareImage}`,
    url: `${SITE_URL}/best-of`,
    type: 'website',
    jsonLd,
  })

  return (
    <main>
      <section className="mx-auto w-full max-w-5xl px-4 sm:px-6 lg:px-8 pt-32 sm:pt-40 pb-16 sm:pb-24">
        <SectionHeading eyebrow="Annual feature" title="Best of" as="h1" />
        <p className="mt-4 max-w-xl text-lg text-muted-foreground">
          Once a year, we go through everything Tampa Bay released and pick the songs that stuck. One song per artist. No rankings.
          A permanent record of what the Bay sounded like.
        </p>

        <ul className="mt-12 space-y-6">
          {bestOfCollections.map((c, i) => (
            <li key={c.year}>
              <Link
                to={c.path}
                className="group grid gap-6 rounded-2xl border border-white/[0.06] bg-card/40 p-5 sm:p-6 transition-colors hover:border-white/20 hover:bg-card/70 sm:grid-cols-[12rem_1fr] sm:items-center"
              >
                <img
                  src={c.artwork}
                  alt={`${c.title} artwork`}
                  loading={i === 0 ? 'eager' : 'lazy'}
                  width={640}
                  height={640}
                  className="aspect-square w-full max-w-[14rem] rounded-xl object-cover ring-1 ring-white/10"
                />
                <div>
                  {i === 0 && <span className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Latest</span>}
                  <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight">{c.title}</h2>
                  <p className="mt-2 text-muted-foreground">{c.subheading}</p>
                  <p className="mt-4 text-sm text-muted-foreground">
                    {c.stats.songsConsidered.toLocaleString()} songs considered · {c.selections.length} selected · {c.byline.name}
                  </p>
                  <span className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-foreground">
                    Read the feature
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <Footer />
    </main>
  )
}
