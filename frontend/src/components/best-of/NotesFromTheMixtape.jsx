import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Play, User } from 'lucide-react'
import { Prose, SectionHeading } from './Prose'
import { StreamingButtons } from './StreamingButtons'
import { track } from '@/lib/analytics'

/** Click-to-play YouTube embed: no third-party script runs until the reader asks for it. */
function LazyYouTube({ id, title, analytics }) {
  const [playing, setPlaying] = useState(false)

  if (playing) {
    return (
      <div className="aspect-video w-full overflow-hidden rounded-xl bg-black ring-1 ring-white/10">
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          className="h-full w-full"
        />
      </div>
    )
  }

  return (
    <button
      type="button"
      onClick={() => {
        setPlaying(true)
        track('video_play', { provider: 'youtube', video_id: id, feature: 'best_of', ...analytics })
      }}
      className="group relative aspect-video w-full overflow-hidden rounded-xl bg-black ring-1 ring-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      aria-label={`Play video: ${title}`}
    >
      <img
        src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`}
        alt=""
        loading="lazy"
        className="h-full w-full object-cover opacity-80 transition-opacity group-hover:opacity-100"
      />
      <span className="absolute inset-0 flex items-center justify-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-primary text-primary-foreground elev-2 transition-transform group-hover:scale-105">
          <Play className="ml-0.5 h-6 w-6" fill="currentColor" />
        </span>
      </span>
      <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent px-4 pb-3 pt-10 text-left text-sm text-white/90">
        Official video
      </span>
    </button>
  )
}

function Note({ note, selection, year }) {
  const analytics = { year, artist: note.artist, song: note.song, placement: 'notes' }
  const profileHref = selection?.profileSlug ? `/${selection.profileSlug}` : null

  return (
    <article className="grid gap-6 sm:grid-cols-[9rem_1fr] sm:gap-8">
      <div className="flex sm:block items-center gap-4">
        {selection?.artwork ? (
          <img
            src={selection.artwork}
            alt={`${selection.album} artwork`}
            loading="lazy"
            width={640}
            height={640}
            className="h-24 w-24 sm:h-36 sm:w-36 flex-shrink-0 rounded-xl object-cover elev-1 ring-1 ring-white/10"
          />
        ) : (
          <div className="h-24 w-24 sm:h-36 sm:w-36 flex-shrink-0 rounded-xl bg-secondary" aria-hidden="true" />
        )}
        <div className="sm:hidden min-w-0">
          <h3 className="font-display text-xl font-bold leading-tight">{note.artist}</h3>
          <p className="mt-1 text-primary font-medium">“{note.song}”</p>
        </div>
      </div>

      <div className="min-w-0">
        <div className="hidden sm:block">
          <h3 className="font-display text-2xl font-bold leading-tight">
            {note.artist} <span className="text-white/25 font-normal">—</span>{' '}
            <span className="text-primary">“{note.song}”</span>
          </h3>
        </div>

        {note.video?.provider === 'youtube' && (
          <div className="mt-5">
            <LazyYouTube id={note.video.id} title={note.video.title} analytics={analytics} />
          </div>
        )}

        <Prose paragraphs={note.paragraphs} size="md" className="mt-4 sm:mt-5 space-y-4" />

        <div className="mt-5 flex flex-wrap items-center gap-2">
          <StreamingButtons spotifyUrl={selection?.spotify?.url} appleUrl={selection?.apple?.url} analytics={analytics} />
          {profileHref && (
            <Link
              to={profileHref}
              className="inline-flex h-9 items-center gap-2 rounded-md px-3 text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              <User className="h-4 w-4" />
              Artist profile
            </Link>
          )}
        </div>
      </div>
    </article>
  )
}

/** The 16 editorial highlights. These are highlights, not rankings. */
export function NotesFromTheMixtape({ collection, index = 3 }) {
  const { editorial, selections, year } = collection
  const byId = new Map(selections.map((s) => [s.id, s]))

  return (
    <section id="notes" className="mx-auto w-full max-w-5xl px-4 sm:px-6 lg:px-8 py-16 sm:py-24 border-t border-white/[0.06]">
      <div className="max-w-2xl">
        <SectionHeading index={index} eyebrow="Highlights, not rankings" title={editorial.notes.heading} />
        <Prose paragraphs={[editorial.notes.intro]} className="mt-6" />
      </div>

      <div className="mt-14 space-y-14 sm:space-y-16">
        {editorial.notes.entries.map((note) => (
          <Note key={note.selectionId} note={note} selection={byId.get(note.selectionId)} year={year} />
        ))}
      </div>
    </section>
  )
}
