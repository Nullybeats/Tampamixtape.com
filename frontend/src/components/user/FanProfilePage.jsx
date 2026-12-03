import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useAuth } from '@/context/AuthContext'
import {
  Heart,
  Music,
  Camera,
  Pencil,
  Share2,
  Instagram,
  Twitter,
  Youtube,
  Globe,
  Music2,
  ExternalLink,
  Loader2,
} from 'lucide-react'
import { AvatarCropModal } from './AvatarCropModal'
import { formatRelativeDate } from '@/components/feed/utils'

const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3001').replace(/\/$/, '')

const LINKS = [
  { key: 'instagramUrl', label: 'Instagram', icon: Instagram, placeholder: 'https://instagram.com/you' },
  { key: 'twitterUrl', label: 'X (Twitter)', icon: Twitter, placeholder: 'https://x.com/you' },
  { key: 'tiktokUrl', label: 'TikTok', icon: Music2, placeholder: 'https://tiktok.com/@you' },
  { key: 'youtubeUrl', label: 'YouTube', icon: Youtube, placeholder: 'https://youtube.com/@you' },
  { key: 'websiteUrl', label: 'Website', icon: Globe, placeholder: 'https://yoursite.com' },
]

const USERNAME_PATTERN = /^[a-z0-9_]{3,30}$/

function formatLikedDate(dateString) {
  if (!dateString) return ''
  const date = new Date(dateString)
  const days = Math.floor((Date.now() - date.getTime()) / 86400000)
  if (days < 1) return 'Today'
  if (days < 7) return `${days} day${days === 1 ? '' : 's'} ago`
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

function TrackRow({ track, index, isOwnProfile, onUnlike }) {
  const navigate = useNavigate()
  const open = () => track.trackUrl && window.open(track.trackUrl, '_blank', 'noopener')

  return (
    <div
      onClick={open}
      className="group grid grid-cols-[2rem_1fr_auto] sm:grid-cols-[2rem_1fr_9rem_auto] items-center gap-3 rounded-md px-3 py-2 hover:bg-white/[0.06] transition-colors cursor-pointer"
    >
      <span className="text-right text-sm tabular-nums text-muted-foreground">{index + 1}</span>

      <div className="flex min-w-0 items-center gap-3">
        {track.albumImage ? (
          <img src={track.albumImage} alt="" className="h-11 w-11 shrink-0 rounded object-cover" loading="lazy" />
        ) : (
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded bg-secondary">
            <Music className="h-5 w-5 text-muted-foreground" />
          </div>
        )}
        <div className="min-w-0">
          <p className="truncate text-[15px] font-medium group-hover:text-primary transition-colors">
            {track.trackName}
          </p>
          {track.artistSlug ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                navigate(`/${track.artistSlug}`)
              }}
              className="block max-w-full truncate text-sm text-muted-foreground hover:text-foreground hover:underline"
            >
              {track.artistName}
            </button>
          ) : (
            <p className="truncate text-sm text-muted-foreground">{track.artistName}</p>
          )}
        </div>
      </div>

      <span className="hidden sm:block text-sm text-muted-foreground">{formatLikedDate(track.createdAt)}</span>

      <div className="flex items-center gap-1">
        {isOwnProfile ? (
          <button
            type="button"
            aria-label={`Remove ${track.trackName} from liked songs`}
            title="Remove from liked songs"
            onClick={(e) => {
              e.stopPropagation()
              onUnlike(track)
            }}
            className="rounded-full p-2 hover:bg-white/10 transition-colors"
          >
            <Heart className="h-4 w-4 fill-red-500 text-red-500" />
          </button>
        ) : (
          <Heart className="mx-2 h-4 w-4 fill-red-500 text-red-500" />
        )}
        {track.trackUrl && (
          <ExternalLink className="hidden sm:block h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
        )}
      </div>
    </div>
  )
}

function EditProfileDialog({ open, onOpenChange, profile, onSaved }) {
  const { token, user, updateUser } = useAuth()
  const [form, setForm] = useState({})
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open || !profile) return
    setError('')
    setForm({
      name: profile.name || '',
      username: profile.username || '',
      bio: profile.bio || '',
      emailNotifications: user?.emailNotifications !== false,
      ...Object.fromEntries(LINKS.map((l) => [l.key, profile[l.key] || ''])),
    })
    // Only re-seed the form when the dialog opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, profile])

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))

  const handleSave = async (e) => {
    e.preventDefault()
    const username = (form.username || '').trim().toLowerCase()
    if (!form.name?.trim()) return setError('Name is required')
    if (!USERNAME_PATTERN.test(username)) {
      return setError('Username must be 3-30 characters: letters, numbers, and underscores only')
    }
    for (const link of LINKS) {
      const value = form[link.key]?.trim()
      if (value && !/^https?:\/\//i.test(value)) {
        return setError(`${link.label} link must start with https://`)
      }
    }

    setSaving(true)
    setError('')
    try {
      const response = await fetch(`${API_URL}/api/auth/me`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          name: form.name.trim(),
          username,
          bio: form.bio.trim(),
          emailNotifications: !!form.emailNotifications,
          ...Object.fromEntries(LINKS.map((l) => [l.key, form[l.key]?.trim() || ''])),
        }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Failed to save profile')
      updateUser(data.user)
      onSaved(data.user)
      toast.success('Profile updated')
      onOpenChange(false)
    } catch (err) {
      setError(err.message || 'Failed to save profile')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto" data-lenis-prevent>
        <DialogHeader>
          <DialogTitle>Edit profile</DialogTitle>
          <DialogDescription>This is what people see on your fan page.</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSave} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="fan-name">Name</Label>
            <Input id="fan-name" value={form.name || ''} onChange={set('name')} maxLength={100} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="fan-username">Username</Label>
            <div className="flex items-center rounded-md border border-input bg-background focus-within:ring-2 focus-within:ring-ring">
              <span className="pl-3 text-sm text-muted-foreground select-none">tampamixtape.com/fan/</span>
              <input
                id="fan-username"
                value={form.username || ''}
                onChange={(e) => setForm((f) => ({ ...f, username: e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '') }))}
                maxLength={30}
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                className="h-10 min-w-0 flex-1 bg-transparent pr-3 text-sm outline-none"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="fan-bio">Bio</Label>
            <Textarea
              id="fan-bio"
              value={form.bio || ''}
              onChange={set('bio')}
              maxLength={300}
              rows={3}
              placeholder="Tell people what you're listening to"
            />
          </div>

          <div className="space-y-2">
            <Label>Links</Label>
            <div className="space-y-2">
              {LINKS.map(({ key, label, icon: Icon, placeholder }) => (
                <div key={key} className="relative">
                  <Icon className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    aria-label={label}
                    value={form[key] || ''}
                    onChange={set(key)}
                    placeholder={placeholder}
                    className="pl-10"
                    inputMode="url"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 rounded-lg border border-border p-3">
            <div>
              <Label htmlFor="fan-email-notifications">New release emails</Label>
              <p className="mt-1 text-xs text-muted-foreground">
                Email me when artists I follow or have liked drop new music.
              </p>
            </div>
            <Switch
              id="fan-email-notifications"
              checked={!!form.emailNotifications}
              onCheckedChange={(checked) => setForm((f) => ({ ...f, emailNotifications: checked }))}
            />
          </div>

          {error && <p className="text-sm text-red-400">{error}</p>}

          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving} className="gap-2">
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              Save
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function FanProfilePage({ username }) {
  const navigate = useNavigate()
  const { user, token, updateProfile, unlikeTrack } = useAuth()
  const [profile, setProfile] = useState(null)
  const [likedTracks, setLikedTracks] = useState([])
  const [following, setFollowing] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const [cropImage, setCropImage] = useState(null)
  const [newReleases, setNewReleases] = useState([])

  const isOwnProfile = !!user?.username && user.username === profile?.username

  const loadProfile = useCallback(async () => {
    if (!username) {
      setNotFound(true)
      setIsLoading(false)
      return
    }
    setIsLoading(true)
    setNotFound(false)
    try {
      const response = await fetch(`${API_URL}/api/profile/fan/${encodeURIComponent(username)}`)
      if (response.status === 404) {
        setNotFound(true)
        return
      }
      if (!response.ok) throw new Error('Failed to load profile')
      const data = await response.json()
      setProfile(data.profile)
      setLikedTracks(data.likedTracks || [])
      setFollowing(data.following || [])
    } catch (err) {
      console.error('Error loading fan profile:', err)
      toast.error('Could not load this profile')
      setNotFound(true)
    } finally {
      setIsLoading(false)
    }
  }, [username])

  useEffect(() => {
    loadProfile()
  }, [loadProfile])

  // New releases from followed / liked artists — only the owner sees this feed
  useEffect(() => {
    if (!isOwnProfile || !token) {
      setNewReleases([])
      return
    }
    let cancelled = false
    fetch(`${API_URL}/api/feed/following-activity?limit=12`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((response) => (response.ok ? response.json() : { items: [] }))
      .then((data) => {
        if (!cancelled) setNewReleases(data.items || [])
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [isOwnProfile, token])

  const handleAvatarChange = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image must be under 5MB')
      return
    }
    const reader = new FileReader()
    reader.onload = (ev) => setCropImage(ev.target.result)
    reader.onerror = () => toast.error('Failed to read image file')
    reader.readAsDataURL(file)
    e.target.value = ''
  }

  const handleCropSave = async (croppedDataUri) => {
    try {
      await updateProfile({ avatar: croppedDataUri })
      setProfile((p) => ({ ...p, avatar: croppedDataUri }))
      toast.success('Profile photo updated')
    } catch (err) {
      toast.error('Failed to update profile photo', { description: err?.message })
    }
  }

  const handleUnlike = async (track) => {
    const previous = likedTracks
    setLikedTracks((tracks) => tracks.filter((t) => t.trackId !== track.trackId))
    try {
      await unlikeTrack(track.trackId)
      toast('Removed from liked songs')
    } catch {
      setLikedTracks(previous)
      toast.error('Could not remove that song')
    }
  }

  const handleShare = async () => {
    const url = `${window.location.origin}/fan/${profile.username}`
    try {
      if (navigator.share) {
        await navigator.share({ title: `${displayName} on TampaMixtape`, url })
      } else {
        await navigator.clipboard.writeText(url)
        toast.success('Profile link copied')
      }
    } catch (err) {
      if (err?.name !== 'AbortError') toast.error('Could not share this profile')
    }
  }

  const handleSaved = (updatedUser) => {
    setProfile((p) => ({ ...p, ...updatedUser }))
    if (updatedUser.username && updatedUser.username !== username) {
      navigate(`/fan/${updatedUser.username}`, { replace: true })
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    )
  }

  if (notFound || !profile) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center px-4 text-center">
        <Music className="mb-4 h-12 w-12 text-muted-foreground" />
        <h1 className="mb-2 text-2xl font-bold">Fan not found</h1>
        <p className="mb-6 text-muted-foreground">There's no fan profile at this link.</p>
        <Button onClick={() => navigate('/')}>Back to TampaMixtape</Button>
      </div>
    )
  }

  const displayName = profile.name || profile.username
  const initials = displayName.slice(0, 2).toUpperCase()
  const links = LINKS.filter((l) => profile[l.key])
  const stats = [
    `${likedTracks.length} liked song${likedTracks.length === 1 ? '' : 's'}`,
    following.length > 0 && `${following.length} following`,
  ].filter(Boolean)

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Header */}
      <div className="relative overflow-hidden">
        <div aria-hidden className="absolute inset-0 bg-gradient-to-b from-primary/25 via-primary/[0.07] to-background" />
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative mx-auto flex max-w-5xl flex-col items-center gap-6 px-4 pb-8 pt-28 text-center sm:flex-row sm:items-end sm:text-left"
        >
          <div className="relative group shrink-0">
            {profile.avatar ? (
              <img
                src={profile.avatar}
                alt={displayName}
                className="h-36 w-36 rounded-full object-cover shadow-2xl shadow-black/60 sm:h-44 sm:w-44"
              />
            ) : (
              <div className="flex h-36 w-36 items-center justify-center rounded-full bg-secondary shadow-2xl shadow-black/60 sm:h-44 sm:w-44">
                <span className="font-display text-5xl font-bold text-muted-foreground">{initials}</span>
              </div>
            )}
            {isOwnProfile && (
              <>
                <label
                  htmlFor="fan-avatar-upload"
                  className="absolute inset-0 flex cursor-pointer flex-col items-center justify-center rounded-full bg-black/60 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100"
                >
                  <Camera className="h-6 w-6 text-white" />
                  <span className="mt-1 text-xs text-white">Change photo</span>
                </label>
                <input
                  id="fan-avatar-upload"
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarChange}
                  className="sr-only"
                />
              </>
            )}
          </div>

          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Fan</p>
            <h1 className="mt-1 break-words font-display text-4xl font-bold tracking-tight sm:text-6xl">
              {displayName}
            </h1>
            <p className="mt-3 text-sm text-muted-foreground">
              <span className="text-foreground/80">@{profile.username}</span>
              {stats.map((s) => (
                <span key={s}> · {s}</span>
              ))}
            </p>
            {profile.bio && (
              <p className="mt-3 max-w-xl whitespace-pre-line text-sm text-foreground/80">{profile.bio}</p>
            )}
          </div>
        </motion.div>
      </div>

      <div className="mx-auto max-w-5xl px-4 pb-32">
        {/* Actions + links */}
        <div className="flex flex-wrap items-center justify-center gap-2 py-4 sm:justify-start">
          {isOwnProfile && (
            <Button variant="outline" size="sm" className="gap-2 rounded-full" onClick={() => setEditOpen(true)}>
              <Pencil className="h-3.5 w-3.5" />
              Edit profile
            </Button>
          )}
          <Button variant="outline" size="sm" className="gap-2 rounded-full" onClick={handleShare}>
            <Share2 className="h-3.5 w-3.5" />
            Share
          </Button>
          {links.map(({ key, label, icon: Icon }) => (
            <a
              key={key}
              href={profile[key]}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={label}
              title={label}
              className="rounded-full p-2 text-muted-foreground transition-colors hover:bg-white/10 hover:text-foreground"
            >
              <Icon className="h-4 w-4" />
            </a>
          ))}
        </div>

        {/* New releases from followed / liked artists (owner only) */}
        {isOwnProfile && (
          <section className="mt-6">
            <h2 className="mb-3 font-display text-xl font-bold">New from artists you follow</h2>
            {newReleases.length === 0 ? (
              <p className="rounded-xl border border-white/[0.06] px-4 py-6 text-sm text-muted-foreground">
                Follow artists or like their songs, and their new releases will show up here.
              </p>
            ) : (
              <div className="-mx-4 flex gap-4 overflow-x-auto px-4 pb-2 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
                {newReleases.map((release) => (
                  <button
                    key={release.id}
                    type="button"
                    onClick={() => {
                      if (release.releaseData?.appleMusicUrl) {
                        window.open(release.releaseData.appleMusicUrl, '_blank', 'noopener')
                      } else if (release.artistSlug) {
                        navigate(`/${release.artistSlug}`)
                      }
                    }}
                    className="group w-36 shrink-0 text-left"
                  >
                    {release.image ? (
                      <img
                        src={release.image}
                        alt=""
                        className="h-36 w-36 rounded-lg object-cover transition-transform group-hover:scale-[1.03]"
                        loading="lazy"
                      />
                    ) : (
                      <div className="flex h-36 w-36 items-center justify-center rounded-lg bg-secondary">
                        <Music className="h-8 w-8 text-muted-foreground" />
                      </div>
                    )}
                    <p className="mt-2 truncate text-sm font-medium group-hover:text-primary transition-colors">
                      {release.releaseData?.name}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">{release.artistName}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {[release.releaseData?.type, formatRelativeDate(release.timestamp)].filter(Boolean).join(' · ')}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Following */}
        {following.length > 0 && (
          <section className="mt-6">
            <h2 className="mb-3 font-display text-xl font-bold">Following</h2>
            <div className="-mx-4 flex gap-4 overflow-x-auto px-4 pb-2 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
              {following.map((artist) => (
                <button
                  key={artist.id}
                  type="button"
                  onClick={() => artist.profileSlug && navigate(`/${artist.profileSlug}`)}
                  className="group w-28 shrink-0 text-center"
                >
                  {artist.avatar ? (
                    <img
                      src={artist.avatar}
                      alt=""
                      className="h-28 w-28 rounded-full object-cover transition-transform group-hover:scale-[1.03]"
                      loading="lazy"
                    />
                  ) : (
                    <div className="flex h-28 w-28 items-center justify-center rounded-full bg-secondary">
                      <Music className="h-8 w-8 text-muted-foreground" />
                    </div>
                  )}
                  <p className="mt-2 truncate text-sm font-medium group-hover:text-primary transition-colors">
                    {artist.artistName}
                  </p>
                  <p className="text-xs text-muted-foreground">Artist</p>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Liked songs */}
        <section className="mt-8">
          <h2 className="mb-3 font-display text-xl font-bold">Liked Songs</h2>
          {likedTracks.length === 0 ? (
            <div className="flex flex-col items-center rounded-xl border border-white/[0.06] py-14 text-center">
              <Heart className="mb-4 h-10 w-10 text-muted-foreground" />
              <h3 className="mb-1 text-lg font-semibold">No liked songs yet</h3>
              <p className="mb-5 max-w-sm text-sm text-muted-foreground">
                {isOwnProfile
                  ? 'Hit the heart on any track and it will show up here.'
                  : `${displayName} hasn't liked any songs yet.`}
              </p>
              {isOwnProfile && <Button onClick={() => navigate('/artists')}>Discover Tampa artists</Button>}
            </div>
          ) : (
            <div>
              <div className="grid grid-cols-[2rem_1fr_auto] sm:grid-cols-[2rem_1fr_9rem_auto] gap-3 border-b border-white/[0.08] px-3 pb-2 text-xs uppercase tracking-wider text-muted-foreground">
                <span className="text-right">#</span>
                <span>Title</span>
                <span className="hidden sm:block">Liked</span>
                <span className="w-16" />
              </div>
              <div className="mt-2">
                {likedTracks.map((track, index) => (
                  <TrackRow
                    key={track.id}
                    track={track}
                    index={index}
                    isOwnProfile={isOwnProfile}
                    onUnlike={handleUnlike}
                  />
                ))}
              </div>
            </div>
          )}
        </section>
      </div>

      {isOwnProfile && (
        <>
          <EditProfileDialog open={editOpen} onOpenChange={setEditOpen} profile={profile} onSaved={handleSaved} />
          <AvatarCropModal
            imageSrc={cropImage}
            isOpen={!!cropImage}
            onClose={() => setCropImage(null)}
            onSave={handleCropSave}
          />
        </>
      )}
    </div>
  )
}
