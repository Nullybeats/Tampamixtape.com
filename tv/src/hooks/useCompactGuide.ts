import { useEffect, useState } from 'react'

function useMatch(query: string): boolean {
  const [matches, setMatches] = useState(() => (typeof window !== 'undefined' ? window.matchMedia(query).matches : false))
  useEffect(() => {
    const mq = window.matchMedia(query)
    const onChange = () => setMatches(mq.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [query])
  return matches
}

/** True on phone-width viewports, where the guide shows 2 slots and 3 rows. */
export function useCompactGuide(): boolean {
  return useMatch('(max-width: 767px)')
}
