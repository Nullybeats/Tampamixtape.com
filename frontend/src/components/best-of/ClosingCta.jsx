import { Link } from 'react-router-dom'
import { ArrowRight, Users, Disc3, Flame } from 'lucide-react'

const links = [
  { to: '/artists', icon: Users, title: 'Artist directory', text: 'Every Tampa Bay artist on the radar, searchable by genre and region.' },
  { to: '/releases', icon: Disc3, title: 'Release calendar', text: 'New singles and albums from the Bay, updated as they drop.' },
  { to: '/#hot100', icon: Flame, title: 'Tampa Hot 100', text: 'Who is rising right now, ranked by live demand.' },
]

export function ClosingCta() {
  return (
    <section className="mx-auto w-full max-w-5xl px-4 sm:px-6 lg:px-8 py-16 sm:py-24 border-t border-white/[0.06]">
      <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">Discover more Tampa Bay music.</h2>
      <p className="mt-3 max-w-xl text-muted-foreground">
        Best of is one night a year. The rest of Tampa Mixtape is the other 364.
      </p>

      <ul className="mt-8 grid gap-3 sm:grid-cols-3">
        {links.map(({ to, icon: Icon, title, text }) => (
          <li key={to}>
            <Link
              to={to}
              className="group flex h-full flex-col rounded-2xl border border-white/[0.06] bg-card/40 p-5 transition-colors hover:border-white/20 hover:bg-card/70"
            >
              <Icon className="h-5 w-5 text-primary" />
              <span className="mt-4 flex items-center gap-2 font-semibold">
                {title}
                <ArrowRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
              </span>
              <span className="mt-1 text-sm text-muted-foreground">{text}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
