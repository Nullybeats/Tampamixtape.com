/// <reference types="youtube" />

/**
 * Loads the YouTube IFrame Player API exactly once and resolves when `YT.Player`
 * is ready to use. Safe to call from many components concurrently.
 */
let apiPromise: Promise<typeof YT> | null = null

export function loadYouTubeApi(): Promise<typeof YT> {
  if (apiPromise) return apiPromise
  apiPromise = new Promise((resolve) => {
    if (window.YT?.Player) {
      resolve(window.YT)
      return
    }
    const previous = window.onYouTubeIframeAPIReady
    window.onYouTubeIframeAPIReady = () => {
      previous?.()
      resolve(window.YT)
    }
    if (!document.querySelector('script[src^="https://www.youtube.com/iframe_api"]')) {
      const tag = document.createElement('script')
      tag.src = 'https://www.youtube.com/iframe_api'
      tag.async = true
      document.head.appendChild(tag)
    }
  })
  return apiPromise
}

/** Chromeless embed parameters shared by every player we create. */
export function chromelessPlayerVars(): YT.PlayerVars {
  return {
    autoplay: 1,
    mute: 1,
    controls: 0,
    modestbranding: 1,
    rel: 0,
    disablekb: 1,
    fs: 0,
    iv_load_policy: 3,
    playsinline: 1,
    cc_load_policy: 0,
    origin: window.location.origin,
  }
}

export interface CreatePlayerOptions {
  videoId: string
  startSeconds: number
  onReady?: (player: YT.Player) => void
  onStateChange?: (state: YT.PlayerState, player: YT.Player) => void
  onError?: (code: number) => void
}

export async function createPlayer(mount: HTMLElement, options: CreatePlayerOptions): Promise<YT.Player> {
  const api = await loadYouTubeApi()
  return new Promise((resolve) => {
    const player: YT.Player = new api.Player(mount, {
      width: '100%',
      height: '100%',
      videoId: options.videoId,
      playerVars: { ...chromelessPlayerVars(), start: Math.floor(options.startSeconds) },
      events: {
        onReady: () => {
          options.onReady?.(player)
          resolve(player)
        },
        onStateChange: (e) => options.onStateChange?.(e.data, player),
        onError: (e) => options.onError?.(e.data as number),
      },
    })
  })
}

declare global {
  interface Window {
    onYouTubeIframeAPIReady?: () => void
  }
}
