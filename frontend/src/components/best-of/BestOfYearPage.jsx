import { useEffect, useMemo } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'
import { track } from '@/lib/analytics'
import { Footer } from '@/components/landing/Footer'
import { getBestOfCollection, SITE_URL } from '@/data/best-of'
import { BestOfHero } from './BestOfHero'
import { BestOfNumbers } from './BestOfNumbers'
import { NotesFromTheMixtape } from './NotesFromTheMixtape'
import { PlaylistEmbed } from './PlaylistEmbed'
import { ClassOf } from './ClassOf'
import { ClosingCta } from './ClosingCta'
import { Prose, SectionHeading } from './Prose'
import { VideoLightbox } from './VideoLightbox'

function buildJsonLd(c) {
  const url = `${SITE_URL}${c.path}`
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Article',
        '@id': `${url}#article`,
        headline: c.seo.title.replace(/\s*\|\s*Tampa Mixtape$/, ''),
        alternativeHeadline: c.subheading,
        description: c.seo.description,
        image: [`${SITE_URL}${c.shareImage}`, `${SITE_URL}${c.artwork}`],
        datePublished: c.publishedAt,
        dateModified: c.publishedAt,
        inLanguage: 'en-US',
        mainEntityOfPage: url,
        author: { '@type': 'Person', name: c.byline.name, jobTitle: c.byline.role },
        publisher: {
          '@type': 'Organization',
          name: 'Tampa Mixtape',
          url: SITE_URL,
          logo: { '@type': 'ImageObject', url: `${SITE_URL}/favicon.png` },
        },
        about: { '@type': 'MusicPlaylist', '@id': `${url}#playlist` },
      },
      {
        '@type': 'MusicPlaylist',
        '@id': `${url}#playlist`,
        name: c.title,
        description: c.subheading,
        numTracks: c.selections.length,
        url: c.spotify.playlistUrl,
        image: `${SITE_URL}${c.artwork}`,
        track: c.selections.map((s) => ({
          '@type': 'MusicRecording',
          name: s.song,
          byArtist: { '@type': 'MusicGroup', name: s.artist },
          inAlbum: s.album ? { '@type': 'MusicAlbum', name: s.album } : undefined,
          url: s.spotify?.url,
          sameAs: s.apple?.url ? [s.apple.url] : undefined,
        })),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Tampa Mixtape', item: SITE_URL },
          { '@type': 'ListItem', position: 2, name: 'Best of', item: `${SITE_URL}/best-of` },
          { '@type': 'ListItem', position: 3, name: c.shortTitle, item: url },
        ],
      },
    ],
  }
}

/**
 * /best-of/:year — a full annual editorial feature, driven entirely by the
 * collection's data file (src/data/best-of/<year>.js).
 */
export function BestOfYearPage() {
  const { year } = useParams()
  const collection = getBestOfCollection(year)

  const jsonLd = useMemo(() => (collection ? buildJsonLd(collection) : null), [collection])

  useDocumentMeta({
    title: collection?.seo.title,
    description: collection?.seo.description,
    image: collection ? `${SITE_URL}${collection.shareImage}` : undefined,
    url: collection ? `${SITE_URL}${collection.path}` : undefined,
    type: 'article',
    jsonLd,
  })

  useEffect(() => {
    if (collection) track('best_of_viewed', { year: collection.year })
  }, [collection])

  if (!collection) return <Navigate to="/best-of" replace />

  const { editorial } = collection

  return (
    <main>
      <nav aria-label="Breadcrumb" className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8 pt-24 -mb-20 sm:-mb-28 relative z-10">
        <ol className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <li><Link to="/" className="hover:text-foreground">Home</Link></li>
          <li aria-hidden="true"><ChevronRight className="h-3 w-3" /></li>
          <li><Link to="/best-of" className="hover:text-foreground">Best of</Link></li>
          <li aria-hidden="true"><ChevronRight className="h-3 w-3" /></li>
          <li aria-current="page" className="text-foreground">{collection.year}</li>
        </ol>
      </nav>

      <BestOfHero collection={collection} />

      {/* Editorial opening */}
      <section className="mx-auto w-full max-w-5xl px-4 sm:px-6 lg:px-8 pt-4 pb-6 sm:pb-10">
        <div className="max-w-2xl">
          <p className="font-display text-xl sm:text-2xl font-semibold leading-snug tracking-tight text-foreground">
            {editorial.standfirst}
          </p>
          <Prose paragraphs={editorial.intro} className="mt-8" />
        </div>
      </section>

      <BestOfNumbers collection={collection} index={1} />

      <section className="mx-auto w-full max-w-5xl px-4 sm:px-6 lg:px-8 py-16 sm:py-24 border-t border-white/[0.06]">
        <div className="max-w-2xl">
          <SectionHeading index={2} eyebrow="The rule" title={editorial.oneSong.heading} />
          <Prose paragraphs={editorial.oneSong.paragraphs} className="mt-8" />
        </div>
      </section>

      <NotesFromTheMixtape collection={collection} index={3} />

      <section className="mx-auto w-full max-w-5xl px-4 sm:px-6 lg:px-8 py-16 sm:py-24 border-t border-white/[0.06]">
        <div className="max-w-2xl space-y-16">
          {editorial.closing.map((block, i) => {
            // The final line of the last block opens the closing video when one is set.
            const isLast = i === editorial.closing.length - 1
            const finalLine = block.paragraphs[block.paragraphs.length - 1]
            const videoLine = isLast && collection.closingVideo ? finalLine.replace(/^\*\*|\*\*$/g, '') : null
            const paragraphs = videoLine ? block.paragraphs.slice(0, -1) : block.paragraphs
            return (
              <div key={block.heading}>
                <SectionHeading index={4 + i} eyebrow={i === 0 ? 'The sound' : 'The tradition'} title={block.heading} />
                <Prose paragraphs={paragraphs} className="mt-8" />
                {videoLine && (
                  <p className="mt-6 text-[1.0625rem] sm:text-lg leading-[1.75]">
                    <VideoLightbox video={collection.closingVideo} label={videoLine} analytics={{ year: collection.year, placement: 'closing' }} />
                  </p>
                )}
              </div>
            )
          })}
          <p className="text-muted-foreground">{editorial.signoff}</p>
        </div>
      </section>

      <PlaylistEmbed collection={collection} index={6} />
      <ClassOf collection={collection} index={7} />
      <ClosingCta />
      <Footer />
    </main>
  )
}
