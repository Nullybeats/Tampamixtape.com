import { useState, useEffect, useRef, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Bell, Music } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { formatTimeAgo } from '@/components/feed/utils'
import { cn } from '@/lib/utils'

const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3001').replace(/\/$/, '')
const POLL_INTERVAL_MS = 60 * 1000

/**
 * Bell + dropdown listing new releases from artists the user follows or has liked.
 * `children` render at the bottom of the dropdown (used for the account status block).
 * `dotClassName` colors the idle dot shown when there is nothing unread.
 */
export function NotificationBell({ dotClassName, children }) {
  const navigate = useNavigate()
  const { token, isAuthenticated } = useAuth()
  const [open, setOpen] = useState(false)
  const [items, setItems] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const containerRef = useRef(null)

  const load = useCallback(async () => {
    if (!token) return
    try {
      const response = await fetch(`${API_URL}/api/notifications`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!response.ok) return
      const data = await response.json()
      setItems(data.items || [])
      setUnreadCount(data.unreadCount || 0)
    } catch {
      // Notifications are non-critical; stay quiet and retry on the next poll
    }
  }, [token])

  useEffect(() => {
    if (!isAuthenticated || !token) return
    load()
    const timer = setInterval(load, POLL_INTERVAL_MS)
    return () => clearInterval(timer)
  }, [isAuthenticated, token, load])

  // Close when clicking outside or pressing Escape
  useEffect(() => {
    if (!open) return
    const onPointerDown = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) setOpen(false)
    }
    const onKeyDown = (e) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  const toggle = () => {
    const next = !open
    setOpen(next)
    if (next && unreadCount > 0) {
      // Opening the list counts as seeing it; rows keep their "new" marker until the next load
      setUnreadCount(0)
      fetch(`${API_URL}/api/notifications/read`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => {})
    }
    if (!next) setItems((list) => list.map((n) => ({ ...n, read: true })))
  }

  const openItem = (item) => {
    setOpen(false)
    if (item.artistSlug) navigate(`/${item.artistSlug}`)
    else if (item.url) window.open(item.url, '_blank', 'noopener')
  }

  if (!isAuthenticated) return null

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={toggle}
        aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : 'Notifications'}
        aria-expanded={open}
        className="relative p-2 rounded-lg hover:bg-secondary transition-colors"
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 ? (
          <span className="absolute -top-0.5 -right-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold leading-none text-white">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        ) : (
          dotClassName && <span className={cn('absolute top-1 right-1 w-2.5 h-2.5 rounded-full', dotClassName)} />
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            transition={{ duration: 0.15 }}
            className="absolute -right-12 md:right-0 mt-2 w-[min(20rem,calc(100vw-1.5rem))] bg-card border border-border rounded-lg shadow-xl z-50 overflow-hidden"
          >
            <div className="p-4 border-b border-border">
              <h3 className="text-sm font-semibold">Notifications</h3>
            </div>

            {items.length === 0 ? (
              <p className="px-4 py-6 text-center text-sm text-muted-foreground">
                Nothing yet. Follow artists or like their songs and you'll hear about it here when they drop new music.
              </p>
            ) : (
              <div className="max-h-80 overflow-y-auto" data-lenis-prevent>
                {items.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => openItem(item)}
                    className={cn(
                      'flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-white/[0.06]',
                      !item.read && 'bg-primary/[0.07]'
                    )}
                  >
                    {item.image ? (
                      <img src={item.image} alt="" className="h-11 w-11 shrink-0 rounded object-cover" loading="lazy" />
                    ) : (
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded bg-secondary">
                        <Music className="h-5 w-5 text-muted-foreground" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-sm leading-snug">
                        <span className="font-semibold">{item.artistName}</span>{' '}
                        <span className="text-muted-foreground">dropped</span>{' '}
                        <span className="font-medium">{item.title}</span>
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {[item.releaseType, formatTimeAgo(item.createdAt)].filter(Boolean).join(' · ')}
                      </p>
                    </div>
                    {!item.read && <span className="h-2 w-2 shrink-0 rounded-full bg-primary" />}
                  </button>
                ))}
              </div>
            )}

            {children && <div className="border-t border-border">{children}</div>}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
