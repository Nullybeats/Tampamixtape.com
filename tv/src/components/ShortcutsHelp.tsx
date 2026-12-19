const KEYS: Array<[string, string]> = [
  ['↑ ↓', 'Channel'],
  ['0–9', 'Go to channel'],
  ['← →', 'Volume'],
  ['Space', 'Pause'],
  ['M', 'Mute'],
  ['F', 'Fullscreen'],
  ['T', 'Theater'],
  ['G', 'TV Guide'],
  ['L', 'Lights'],
  ['P', 'Power'],
]

/** Keyboard shortcuts, readable, on request. */
export function ShortcutsHelp() {
  return (
    <details className="shortcuts mx-auto w-max max-w-full text-left">
      <summary>Keyboard shortcuts</summary>
      <dl>
        {KEYS.map(([k, label]) => (
          <div key={k}>
            <dt>
              <kbd>{k}</kbd>
            </dt>
            <dd>{label}</dd>
          </div>
        ))}
      </dl>
    </details>
  )
}
