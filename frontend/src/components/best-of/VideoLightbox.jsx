import { useState } from 'react'
import * as DialogPrimitive from '@radix-ui/react-dialog'
import { Play, X } from 'lucide-react'
import { track } from '@/lib/analytics'

/**
 * A line of text that opens a short self-hosted video in a lightbox.
 * The text stays exactly as written; only the behaviour is added.
 */
export function VideoLightbox({ video, label, analytics = {}, className = '' }) {
  const [open, setOpen] = useState(false)

  const onOpenChange = (next) => {
    setOpen(next)
    if (next) track('video_play', { provider: 'self_hosted', video: video.src, feature: 'best_of', ...analytics })
  }

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Trigger asChild>
        <button
          type="button"
          className={`group inline-flex items-center gap-2.5 text-left font-semibold text-foreground underline decoration-primary/60 decoration-2 underline-offset-[6px] transition-colors hover:decoration-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-sm ${className}`}
          aria-label={`${label} (plays a video)`}
        >
          {label}
          <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground transition-transform group-hover:scale-110" aria-hidden="true">
            <Play className="ml-0.5 h-3 w-3" fill="currentColor" />
          </span>
        </button>
      </DialogPrimitive.Trigger>

      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0" />
        <DialogPrimitive.Content
          className="fixed left-1/2 top-1/2 z-50 w-[min(92vw,calc(85vh*9/16))] -translate-x-1/2 -translate-y-1/2 focus:outline-none data-[state=open]:animate-in data-[state=open]:zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:zoom-out-95"
          aria-describedby={undefined}
        >
          <DialogPrimitive.Title className="sr-only">{video.title || label}</DialogPrimitive.Title>
          {open && (
            <video
              src={video.src}
              poster={video.poster}
              autoPlay
              controls
              playsInline
              className="aspect-[9/16] w-full rounded-2xl bg-black object-contain ring-1 ring-white/10 elev-3"
            />
          )}
          <DialogPrimitive.Close className="absolute -top-3 -right-3 flex h-9 w-9 items-center justify-center rounded-full bg-card text-foreground ring-1 ring-white/15 transition-colors hover:bg-secondary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary">
            <X className="h-4 w-4" />
            <span className="sr-only">Close</span>
          </DialogPrimitive.Close>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}
