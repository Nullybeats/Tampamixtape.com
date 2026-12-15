import '../styles/tv.css'

interface Props {
  on: boolean
  onToggle: () => void
}

/** Rectangular latching push key with a red power LED beside it. */
export function PowerButton({ on, onToggle }: Props) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <button
        type="button"
        onClick={onToggle}
        aria-pressed={on}
        aria-label={on ? 'Turn TV off' : 'Turn TV on'}
        data-pressed={on}
        className="power-key relative outline-none focus-visible:ring-2 focus-visible:ring-coral/70"
      />
      <span aria-hidden data-on={on} className="power-led" />
      <span className="badge-label">Power</span>
    </div>
  )
}
