import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Search, X } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { SectionHeading } from './Prose'
import { StreamingButtons } from './StreamingButtons'

const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3001').replace(/\/$/, '')

/**
 * Pull live profile data (avatar, current artist name) for every selection that has a
 * Tampa Mixtape profile, in a single request. The grid renders immediately from the
 * static data; this only enriches it when the API answers.
 */
function useProfileEnrichment(selections) {
  const [profiles, setProfiles] = useState({})

  useEffect(() => {
    const slugs = selections.map((s) => s.profileSlug).filter(Boolean)
    if (slugs.length === 0) return
    const controller = new AbortController()

    fetch(`${API_URL}/api/artists/by-slugs?slugs=${encodeURIComponent(slugs.join(','))}`, { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data?.artists) return
        setProfiles(Object.fromEntries(data.artists.map((a) => [a.profileSlug, a])))
      })
      .catch(() => {})

    return () => controller.abort()
  }, [selections])

  return profiles
}

function normalize(s) {
  return (s || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
}

function ArtistTile({ selection, profile, year }) {
  const profileHref = selection.profileSlug ? `/${selection.profileSlug}` : null
  const analytics = { year, artist: selection.artist, song: selection.song, placement: 'class_of' }

  const name = (
    <span className="font-semibold leading-tight line-clamp-2">{selection.artist}</span>
  )

  return (
    <li className="group flex flex-col">
      <div className="relative aspect-square overflow-hidden rounded-xl bg-secondary ring-1 ring-white/[0.06]">
        {selection.artwork && (
          <img
            src={selection.artwork}
            alt={`${selection.album} artwork`}
            loading="lazy"
            width={640}
            height={640}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        )}
        {profile?.avatar && (
          <img
            src={profile.avatar}
            alt=""
            loading="lazy"
            className="absolute bottom-2 left-2 h-9 w-9 rounded-full object-cover ring-2 ring-background"
          />
        )}
      </div>

      <div className="mt-3 flex flex-col gap-0.5 min-w-0">
        {profileHref ? (
          <Link to={profileHref} className="transition-colors hover:text-primary">{name}</Link>
        ) : (
          name
        )}
        <span className="text-sm text-muted-foreground line-clamp-2">“{selection.song}”</span>
      </div>

      <StreamingButtons
        variant="icons"
        spotifyUrl={selection.spotify?.url}
        appleUrl={selection.apple?.url}
        analytics={analytics}
        className="mt-2.5"
      />
    </li>
  )
}

/** All 100 selected artists, alphabetical. No rankings, no positions. */
export function ClassOf({ collection, index = 6 }) {
  const { selections, year } = collection
  const [query, setQuery] = useState('')
  const profiles = useProfileEnrichment(selections)

  const visible = useMemo(() => {
    const q = normalize(query.trim())
    if (!q) return selections
    return selections.filter(
      (s) => normalize(s.artist).includes(q) || normalize(s.song).includes(q) || normalize(s.credits).includes(q) || normalize(s.genre).includes(q)
    )
  }, [selections, query])

  return (
    <section id="selections" className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8 py-16 sm:py-24 border-t border-white/[0.06] scroll-mt-24">
      <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div className="max-w-2xl">
          <SectionHeading index={index} eyebrow="Alphabetical · One song per artist" title={`The Class of ${year}`} />
          <p className="mt-4 text-muted-foreground">
            {selections.length} artists. {selections.length} songs. Listed A to Z, because these are selections, not rankings.
          </p>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Find an artist, song or genre"
            aria-label={`Search the Class of ${year}`}
            className="pl-9 pr-9"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {visible.length === 0 ? (
        <p className="mt-12 text-muted-foreground">No matches for “{query}”.</p>
      ) : (
        <ul className="mt-10 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5" aria-label={`The Class of ${year}`}>
          {visible.map((s) => (
            <ArtistTile key={s.id} selection={s} profile={s.profileSlug ? profiles[s.profileSlug] : null} year={year} />
          ))}
        </ul>
      )}
    </section>
  )
}
