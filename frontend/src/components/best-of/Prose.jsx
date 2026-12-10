import { Fragment } from 'react'
import { cn } from '@/lib/utils'

// Minimal inline markup: **bold** and *italic*. Everything else is plain text.
function renderInline(text) {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g).filter(Boolean)
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) return <strong key={i} className="font-semibold text-foreground">{part.slice(2, -2)}</strong>
    if (part.startsWith('*') && part.endsWith('*')) return <em key={i}>{part.slice(1, -1)}</em>
    return <Fragment key={i}>{part}</Fragment>
  })
}

/** Editorial paragraphs at a comfortable reading measure. */
export function Prose({ paragraphs = [], className, size = 'lg' }) {
  return (
    <div
      className={cn(
        'space-y-6 text-foreground/85',
        size === 'lg' ? 'text-[1.0625rem] sm:text-lg leading-[1.75]' : 'text-base leading-relaxed',
        className
      )}
    >
      {paragraphs.map((p, i) => (
        <p key={i}>{renderInline(p)}</p>
      ))}
    </div>
  )
}

/** Small numbered eyebrow + heading used to open each section. */
export function SectionHeading({ id, index, eyebrow, title, as: Tag = 'h2', className, align = 'left' }) {
  return (
    <div className={cn(align === 'center' && 'text-center', className)}>
      {(index || eyebrow) && (
        <div className={cn('flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.18em] text-primary', align === 'center' && 'justify-center')}>
          {index && <span className="font-mono tabular-nums">{String(index).padStart(2, '0')}</span>}
          {index && eyebrow && <span className="h-px w-6 bg-primary/50" aria-hidden="true" />}
          {eyebrow && <span>{eyebrow}</span>}
        </div>
      )}
      <Tag id={id} className="mt-3 font-display text-3xl sm:text-4xl font-bold tracking-tight">{title}</Tag>
    </div>
  )
}
