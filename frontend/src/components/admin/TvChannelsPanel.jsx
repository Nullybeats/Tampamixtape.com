import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { useAuth } from '@/context/AuthContext'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Tv,
  Plus,
  Trash2,
  ChevronUp,
  ChevronDown,
  Search,
  Loader2,
  ExternalLink,
  Pencil,
  Check,
  X,
  AlertTriangle,
  Eye,
  EyeOff,
  Megaphone,
  Radio,
  Dices,
} from 'lucide-react'

const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3001').replace(/\/$/, '')
const TV_URL = import.meta.env.VITE_TV_URL || 'https://tv.tampamixtape.com'

function formatDuration(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds || 0))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  return h > 0
    ? `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`
    : `${m}:${String(sec).padStart(2, '0')}`
}

/** Accepts "3:45", "1:02:03" or plain seconds. Returns seconds or NaN. */
function parseDurationInput(value) {
  const v = String(value || '').trim()
  if (!v) return NaN
  if (/^\d+$/.test(v)) return parseInt(v, 10)
  const parts = v.split(':').map((p) => parseInt(p, 10))
  if (parts.some((p) => Number.isNaN(p))) return NaN
  return parts.reduce((acc, p) => acc * 60 + p, 0)
}

/**
 * Admin editor for the Tampa Mixtape TV lineup: channels and the YouTube
 * videos each one airs. Everything saved here is served to the TV app from
 * GET /api/tv/channels (cached ~5 minutes).
 */
/** Index (within channel.videos) of the video airing right now, or -1. Mirrors tv/src/lib/schedule.ts. */
function onAirIndex(channel, nowMs = Date.now()) {
  const visible = channel.videos.filter((v) => !v.isHidden)
  const total = visible.reduce((s, v) => s + Math.max(1, v.durationSeconds), 0)
  if (!total) return -1
  let elapsed = Math.floor(nowMs / 1000) % total
  for (const v of visible) {
    const d = Math.max(1, v.durationSeconds)
    if (elapsed < d) return channel.videos.indexOf(v)
    elapsed -= d
  }
  return -1
}

function toLocalInput(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/** One scheduled premiere: while it airs, every set is tuned to it. */
function PremiereCard({ authed }) {
  const [row, setRow] = useState(null)
  const [loaded, setLoaded] = useState(false)
  const [url, setUrl] = useState('')
  const [lookingUp, setLookingUp] = useState(false)
  const [preview, setPreview] = useState(null)
  const [artist, setArtist] = useState('')
  const [duration, setDuration] = useState('')
  const [startsAt, setStartsAt] = useState('')
  const [saving, setSaving] = useState(false)
  const [, setTick] = useState(0)

  useEffect(() => {
    authed('/tv/premiere')
      .then((d) => {
        setRow(d.premiere)
        if (d.premiere) {
          setArtist(d.premiere.artistName || '')
          setDuration(formatDuration(d.premiere.durationSeconds))
          setStartsAt(toLocalInput(d.premiere.startsAt))
        }
      })
      .catch((e) => toast.error(e.message))
      .finally(() => setLoaded(true))
    const id = window.setInterval(() => setTick((t) => t + 1), 15000)
    return () => window.clearInterval(id)
  }, [authed])

  const lookup = async (e) => {
    e.preventDefault()
    setLookingUp(true)
    try {
      const data = await authed(`/tv/lookup?url=${encodeURIComponent(url.trim())}`)
      setPreview(data.video)
      if (data.video.durationSeconds) setDuration(formatDuration(data.video.durationSeconds))
      if (!artist && data.video.channelTitle) setArtist(data.video.channelTitle.replace(/VEVO$| - Topic$/i, ''))
    } catch (err) {
      toast.error(err.message)
    } finally {
      setLookingUp(false)
    }
  }

  const save = async (patch = {}) => {
    const durationSeconds = parseDurationInput(duration)
    const body = {
      youtubeId: preview?.youtubeId || row?.youtubeId,
      title: preview?.title || row?.title,
      artistName: artist,
      durationSeconds: Number.isInteger(durationSeconds) && durationSeconds > 0 ? durationSeconds : undefined,
      startsAt: startsAt ? new Date(startsAt).toISOString() : undefined,
      ...patch,
    }
    if (!body.youtubeId) return toast.error('Look up a video first')
    if (!body.startsAt) return toast.error('Pick a start time')
    setSaving(true)
    try {
      const d = await authed('/tv/premiere', { method: 'PUT', body: JSON.stringify(body) })
      setRow(d.premiere)
      setPreview(null)
      setUrl('')
      toast.success(d.premiere.isActive ? 'Premiere armed. Sets will tune in at start time.' : 'Premiere saved (off)')
    } catch (err) {
      toast.error(err.message)
    } finally {
      setSaving(false)
    }
  }

  const clear = async () => {
    if (!window.confirm('Clear the premiere?')) return
    try {
      await authed('/tv/premiere', { method: 'DELETE' })
      setRow(null)
      setArtist('')
      setDuration('')
      setStartsAt('')
      toast.success('Premiere cleared')
    } catch (err) {
      toast.error(err.message)
    }
  }

  const now = Date.now()
  const startMs = row ? new Date(row.startsAt).getTime() : 0
  const endMs = row ? startMs + row.durationSeconds * 1000 : 0
  const status = !row ? null : !row.isActive ? 'off' : now < startMs ? 'scheduled' : now < endMs ? 'live' : 'ended'
  const video = preview || row

  return (
    <Card className={status === 'live' ? 'border-red-500/50' : ''}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Megaphone className="w-5 h-5 text-primary" />
          Premiere
          {status === 'live' && <Badge variant="destructive" className="gap-1"><Radio className="w-3 h-3" /> Live now</Badge>}
          {status === 'scheduled' && <Badge>Scheduled · {new Date(row.startsAt).toLocaleString()}</Badge>}
          {status === 'ended' && <Badge variant="secondary">Ended</Badge>}
          {status === 'off' && <Badge variant="outline">Off</Badge>}
        </CardTitle>
        <CardDescription>
          Pick a video and a start time, then switch it on. At that moment every set tunes to channel 1, locks the dial, and
          plays the video from the top in sync. When it ends, sets go back to normal.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {!loaded ? (
          <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
        ) : (
          <>
            <form onSubmit={lookup} className="flex flex-col gap-2 sm:flex-row">
              <Input placeholder="Paste the YouTube URL of the premiere" value={url} onChange={(e) => setUrl(e.target.value)} />
              <Button type="submit" variant="secondary" disabled={lookingUp || !url.trim()} className="gap-2">
                {lookingUp ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                Look up
              </Button>
            </form>
            {video && (
              <div className="flex flex-col gap-3 rounded-lg bg-secondary/50 p-3 sm:flex-row">
                <img src={`https://i.ytimg.com/vi/${video.youtubeId}/hqdefault.jpg`} alt="" className="h-24 w-40 shrink-0 rounded object-cover" />
                <div className="min-w-0 flex-1 space-y-2">
                  <p className="truncate font-medium">{video.title}</p>
                  {preview?.still?.likelyStatic && (
                    <p className="flex items-center gap-1 text-xs text-amber-300"><AlertTriangle className="w-3 h-3" /> Looks like cover art, not a video.</p>
                  )}
                  <div className="grid gap-2 sm:grid-cols-3">
                    <div className="space-y-1">
                      <Label className="text-xs">Artist</Label>
                      <Input className="h-8" value={artist} onChange={(e) => setArtist(e.target.value)} placeholder="Artist name" />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Length</Label>
                      <Input className="h-8 font-mono text-xs" value={duration} onChange={(e) => setDuration(e.target.value)} placeholder="m:ss" />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Starts (your local time)</Label>
                      <Input className="h-8" type="datetime-local" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} />
                    </div>
                  </div>
                </div>
              </div>
            )}
            {(video || row) && (
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-2">
                  <Switch
                    checked={Boolean(row?.isActive)}
                    disabled={saving || (!row && !preview)}
                    onCheckedChange={(on) => save({ isActive: on })}
                    aria-label="Premiere on"
                  />
                  <span className="text-sm">{row?.isActive ? 'Armed' : 'Off'}</span>
                </div>
                <Button size="sm" onClick={() => save()} disabled={saving} className="gap-2">
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                  Save
                </Button>
                {row && (
                  <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive" onClick={clear}>
                    Clear
                  </Button>
                )}
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  )
}

export function TvChannelsPanel() {
  const { token } = useAuth()
  const [channels, setChannels] = useState([])
  const [loading, setLoading] = useState(true)
  const [youtubeApiConfigured, setYoutubeApiConfigured] = useState(true)
  const [newChannel, setNewChannel] = useState({ number: '', name: '', description: '' })
  const [creating, setCreating] = useState(false)

  const authed = useCallback(
    async (path, options = {}) => {
      const res = await fetch(`${API_URL}/api/admin${path}`, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
          ...(options.headers || {}),
        },
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`)
      return data
    },
    [token],
  )

  const load = useCallback(async () => {
    if (!token) return
    setLoading(true)
    try {
      const data = await authed('/tv/channels')
      setChannels(data.channels || [])
      setYoutubeApiConfigured(data.youtubeApiConfigured !== false)
    } catch (e) {
      toast.error(e.message)
    } finally {
      setLoading(false)
    }
  }, [authed, token])

  useEffect(() => {
    load()
  }, [load])

  const [seeding, setSeeding] = useState(false)
  const seedLineup = async () => {
    setSeeding(true)
    try {
      const data = await authed('/tv/seed', { method: 'POST' })
      setChannels(data.channels || [])
      toast.success(`Loaded the starter lineup: ${(data.channels || []).length} channels`)
    } catch (e) {
      toast.error(e.message)
    } finally {
      setSeeding(false)
    }
  }

  const replaceChannel = (updated) =>
    setChannels((prev) => prev.map((c) => (c.id === updated.id ? updated : c)))

  const createChannel = async (e) => {
    e.preventDefault()
    setCreating(true)
    try {
      const data = await authed('/tv/channels', { method: 'POST', body: JSON.stringify(newChannel) })
      setChannels((prev) => [...prev, data.channel].sort((a, b) => a.sortOrder - b.sortOrder || a.number - b.number))
      setNewChannel({ number: '', name: '', description: '' })
      toast.success(`Channel ${data.channel.number} created`)
    } catch (err) {
      toast.error(err.message)
    } finally {
      setCreating(false)
    }
  }

  const nextFreeNumber = channels.length ? Math.max(...channels.map((c) => c.number)) + 1 : 2

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Tv className="w-5 h-5 text-primary" />
            Tampa Mixtape TV
          </CardTitle>
          <CardDescription>
            Curate the channels and YouTube videos that air on the TV. Every viewer sees the same program at the same
            time, so the schedule is computed from each channel's playlist and total runtime. Changes reach the TV within
            about five minutes.{' '}
            <a href={TV_URL} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-primary hover:underline">
              Open the TV <ExternalLink className="w-3 h-3" />
            </a>
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!youtubeApiConfigured && (
            <div className="mb-4 flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <p>
                <span className="font-medium">YOUTUBE_API_KEY is not set on the API.</span> Titles are still looked up,
                but you will need to enter each video's duration by hand.
              </p>
            </div>
          )}
          <form onSubmit={createChannel} className="grid gap-3 sm:grid-cols-[90px_1fr_2fr_auto] sm:items-end">
            <div className="space-y-1">
              <Label htmlFor="tv-new-number">Number</Label>
              <Input
                id="tv-new-number"
                type="number"
                min={0}
                max={999}
                placeholder={String(nextFreeNumber)}
                value={newChannel.number}
                onChange={(e) => setNewChannel({ ...newChannel, number: e.target.value })}
                required
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="tv-new-name">Name</Label>
              <Input
                id="tv-new-name"
                placeholder="Tampa Hip-Hop"
                value={newChannel.name}
                onChange={(e) => setNewChannel({ ...newChannel, name: e.target.value })}
                required
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="tv-new-desc">Description (shown in the TV Guide)</Label>
              <Input
                id="tv-new-desc"
                placeholder="Official videos from the Bay's rap scene"
                value={newChannel.description}
                onChange={(e) => setNewChannel({ ...newChannel, description: e.target.value })}
              />
            </div>
            <Button type="submit" disabled={creating} className="gap-2">
              {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              Add channel
            </Button>
          </form>
        </CardContent>
      </Card>

      <PremiereCard authed={authed} />

      {loading ? (
        <div className="flex items-center justify-center py-12 text-muted-foreground">
          <Loader2 className="w-6 h-6 animate-spin" />
        </div>
      ) : channels.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground space-y-4">
            <p>
              No channels yet, so the TV is playing the lineup built into the app. Load that lineup here to curate it,
              or add a channel above.
            </p>
            <Button onClick={seedLineup} disabled={seeding}>
              {seeding && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Load the starter lineup
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {channels.map((channel) => (
            <ChannelCard
              key={channel.id}
              channel={channel}
              authed={authed}
              onChange={replaceChannel}
              onDelete={(id) => setChannels((prev) => prev.filter((c) => c.id !== id))}
            />
          ))}
        </div>
      )}
    </div>
  )
}

function ChannelCard({ channel, authed, onChange, onDelete }) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState({ number: channel.number, name: channel.name, description: channel.description || '' })
  const [saving, setSaving] = useState(false)
  const [url, setUrl] = useState('')
  const [lookingUp, setLookingUp] = useState(false)
  const [preview, setPreview] = useState(null)
  const [manualDuration, setManualDuration] = useState('')
  const [adding, setAdding] = useState(false)
  const [addAnyway, setAddAnyway] = useState(false)

  const totalSeconds = channel.videos.filter((v) => !v.isHidden).reduce((s, v) => s + v.durationSeconds, 0)
  const airing = onAirIndex(channel)

  const patchChannel = async (data) => {
    setSaving(true)
    try {
      const res = await authed(`/tv/channels/${channel.id}`, { method: 'PATCH', body: JSON.stringify(data) })
      onChange(res.channel)
      return true
    } catch (e) {
      toast.error(e.message)
      return false
    } finally {
      setSaving(false)
    }
  }

  const [shuffling, setShuffling] = useState(false)
  const shuffle = async () => {
    setShuffling(true)
    try {
      const res = await authed(`/tv/channels/${channel.id}/shuffle`, { method: 'POST' })
      onChange(res.channel)
      toast.success(`Channel ${channel.number} shuffled`)
    } catch (e) {
      toast.error(e.message)
    } finally {
      setShuffling(false)
    }
  }

  const saveDetails = async () => {
    if (await patchChannel(draft)) {
      setEditing(false)
      toast.success('Channel updated')
    }
  }

  const removeChannel = async () => {
    if (!window.confirm(`Delete channel ${channel.number} "${channel.name}" and its ${channel.videos.length} video(s)?`)) return
    try {
      await authed(`/tv/channels/${channel.id}`, { method: 'DELETE' })
      onDelete(channel.id)
      toast.success('Channel deleted')
    } catch (e) {
      toast.error(e.message)
    }
  }

  const lookup = async (e) => {
    e?.preventDefault()
    if (!url.trim()) return
    setLookingUp(true)
    setPreview(null)
    try {
      const data = await authed(`/tv/lookup?url=${encodeURIComponent(url.trim())}`)
      setPreview(data.video)
      setAddAnyway(false)
      setManualDuration(data.video.durationSeconds ? formatDuration(data.video.durationSeconds) : '')
    } catch (err) {
      toast.error(err.message)
    } finally {
      setLookingUp(false)
    }
  }

  const addVideo = async () => {
    if (!preview) return
    const durationSeconds = parseDurationInput(manualDuration)
    if (!Number.isInteger(durationSeconds) || durationSeconds <= 0) {
      toast.error('Enter the video length as m:ss, h:mm:ss or seconds')
      return
    }
    setAdding(true)
    try {
      const data = await authed(`/tv/channels/${channel.id}/videos`, {
        method: 'POST',
        body: JSON.stringify({ youtubeId: preview.youtubeId, title: preview.title, durationSeconds }),
      })
      onChange({ ...channel, videos: [...channel.videos, data.video] })
      setPreview(null)
      setUrl('')
      setManualDuration('')
      toast.success('Video added')
    } catch (err) {
      toast.error(err.message)
    } finally {
      setAdding(false)
    }
  }

  const removeVideo = async (video) => {
    try {
      await authed(`/tv/videos/${video.id}`, { method: 'DELETE' })
      onChange({ ...channel, videos: channel.videos.filter((v) => v.id !== video.id) })
    } catch (e) {
      toast.error(e.message)
    }
  }

  const updateVideo = async (video, data) => {
    try {
      const res = await authed(`/tv/videos/${video.id}`, { method: 'PATCH', body: JSON.stringify(data) })
      onChange({ ...channel, videos: channel.videos.map((v) => (v.id === video.id ? res.video : v)) })
      return true
    } catch (e) {
      toast.error(e.message)
      return false
    }
  }

  const move = async (index, delta) => {
    const target = index + delta
    if (target < 0 || target >= channel.videos.length) return
    const ids = channel.videos.map((v) => v.id)
    ;[ids[index], ids[target]] = [ids[target], ids[index]]
    try {
      const res = await authed(`/tv/channels/${channel.id}/videos/order`, { method: 'PUT', body: JSON.stringify({ ids }) })
      onChange(res.channel)
    } catch (e) {
      toast.error(e.message)
    }
  }

  return (
    <Card className={channel.isActive ? '' : 'opacity-70'}>
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          {editing ? (
            <div className="grid flex-1 gap-2 sm:grid-cols-[80px_1fr_2fr]">
              <Input
                type="number"
                min={0}
                max={999}
                value={draft.number}
                onChange={(e) => setDraft({ ...draft, number: e.target.value })}
                aria-label="Channel number"
              />
              <Input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} aria-label="Channel name" />
              <Input
                value={draft.description}
                onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                placeholder="Description"
                aria-label="Channel description"
              />
            </div>
          ) : (
            <div className="flex items-start gap-3">
              <span className="font-mono text-3xl font-bold leading-none text-primary tabular-nums">{channel.number}</span>
              <div>
                <CardTitle className="text-lg leading-tight">{channel.name}</CardTitle>
                <CardDescription>{channel.description || <span className="italic">No description</span>}</CardDescription>
                <div className="mt-1 flex flex-wrap gap-2 text-xs text-muted-foreground">
                  <Badge variant="secondary">{channel.videos.length} videos</Badge>
                  <Badge variant="secondary">{formatDuration(totalSeconds)} loop</Badge>
                  {!channel.isActive && <Badge variant="outline">Hidden from TV</Badge>}
                  {channel.shuffledAt && (
                    <Badge variant="outline">
                      Shuffled {new Date(channel.shuffledAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                    </Badge>
                  )}
                </div>
              </div>
            </div>
          )}

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-2 pr-2 text-xs text-muted-foreground">
              <span>On air</span>
              <Switch
                checked={channel.isActive}
                disabled={saving}
                onCheckedChange={(checked) => patchChannel({ isActive: checked })}
                aria-label="Channel active"
              />
            </div>
            <div
              className="flex items-center gap-2 pr-2 text-xs text-muted-foreground"
              title="Put this channel's videos in a new random order once a week"
            >
              <span>Weekly shuffle</span>
              <Switch
                checked={Boolean(channel.autoShuffle)}
                disabled={saving}
                onCheckedChange={async (checked) => {
                  if (await patchChannel({ autoShuffle: checked })) {
                    toast.success(checked ? `Channel ${channel.number} will reshuffle every week` : 'Weekly shuffle off')
                  }
                }}
                aria-label="Shuffle weekly"
              />
            </div>
            {editing ? (
              <>
                <Button size="sm" variant="ghost" onClick={() => setEditing(false)} disabled={saving} aria-label="Cancel">
                  <X className="w-4 h-4" />
                </Button>
                <Button size="sm" onClick={saveDetails} disabled={saving} aria-label="Save">
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                </Button>
              </>
            ) : (
              <>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={shuffle}
                  disabled={shuffling || channel.videos.length < 2}
                  title="Shuffle the videos now"
                  aria-label="Shuffle the videos now"
                >
                  {shuffling ? <Loader2 className="w-4 h-4 animate-spin" /> : <Dices className="w-4 h-4" />}
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setDraft({ number: channel.number, name: channel.name, description: channel.description || '' })
                    setEditing(true)
                  }}
                  aria-label="Edit channel"
                >
                  <Pencil className="w-4 h-4" />
                </Button>
                <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive" onClick={removeChannel} aria-label="Delete channel">
                  <Trash2 className="w-4 h-4" />
                </Button>
              </>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Playlist */}
        {channel.videos.length === 0 ? (
          <p className="rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground">
            No videos yet. A channel with no videos is not shown on the TV.
          </p>
        ) : (
          <ol className="divide-y rounded-lg border">
            {channel.videos.map((video, i) => (
              <VideoRow
                key={video.id}
                video={video}
                index={i}
                onAir={i === airing}
                count={channel.videos.length}
                onMove={(delta) => move(i, delta)}
                onRemove={() => removeVideo(video)}
                onUpdate={(data) => updateVideo(video, data)}
              />
            ))}
          </ol>
        )}

        {/* Add video */}
        <form onSubmit={lookup} className="flex flex-col gap-2 sm:flex-row">
          <Input
            placeholder="Paste a YouTube URL (watch, youtu.be, shorts) or video id"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
          />
          <Button type="submit" variant="secondary" disabled={lookingUp || !url.trim()} className="gap-2">
            {lookingUp ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            Look up
          </Button>
        </form>

        {preview && (
          <div className="flex flex-col gap-3 rounded-lg bg-secondary/50 p-3 sm:flex-row sm:items-start">
            {/* Watch before you add: the player starts in the middle of the video */}
            <iframe
              title="Preview"
              className="aspect-video w-full shrink-0 rounded bg-black sm:w-64"
              src={`https://www.youtube.com/embed/${preview.youtubeId}?start=${Math.max(0, Math.floor((preview.durationSeconds || 120) / 2))}&rel=0&modestbranding=1`}
              allow="autoplay; encrypted-media"
              allowFullScreen
            />
            <div className="min-w-0 flex-1 space-y-1">
              <p className="truncate font-medium">{preview.title}</p>
              {preview.still?.likelyStatic && (
                <div className="rounded-md border border-amber-500/30 bg-amber-500/10 p-2 text-xs text-amber-200">
                  <p className="flex items-center gap-1 font-medium"><AlertTriangle className="w-3 h-3" /> Looks like cover art, not a music video</p>
                  <ul className="mt-1 list-disc pl-4 text-amber-200/80">
                    {preview.still.reasons.map((r) => <li key={r}>{r}</li>)}
                  </ul>
                  <label className="mt-2 flex items-center gap-2">
                    <input type="checkbox" checked={addAnyway} onChange={(e) => setAddAnyway(e.target.checked)} /> Add it anyway
                  </label>
                </div>
              )}
              <p className="truncate text-xs text-muted-foreground">
                {preview.channelTitle || preview.youtubeId}
                {preview.privacyStatus && preview.privacyStatus !== 'public' && ` · ${preview.privacyStatus}`}
              </p>
              <div className="flex flex-wrap items-center gap-2">
                {preview.embeddable === false ? (
                  <Badge variant="destructive">Embedding disabled</Badge>
                ) : (
                  <Badge variant="secondary">Embeddable</Badge>
                )}
                <div className="flex items-center gap-1.5">
                  <Label htmlFor={`dur-${channel.id}`} className="text-xs">Length</Label>
                  <Input
                    id={`dur-${channel.id}`}
                    className="h-8 w-28 font-mono text-xs"
                    placeholder="m:ss"
                    value={manualDuration}
                    onChange={(e) => setManualDuration(e.target.value)}
                  />
                </div>
              </div>
            </div>
            <div className="flex gap-2">
              <Button variant="ghost" size="sm" onClick={() => setPreview(null)}>
                Cancel
              </Button>
              <Button size="sm" onClick={addVideo} disabled={adding || preview.embeddable === false || (preview.still?.likelyStatic && !addAnyway)} className="gap-2">
                {adding ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                Add to channel
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

function VideoRow({ video, index, count, onAir, onMove, onRemove, onUpdate }) {
  const [editing, setEditing] = useState(false)
  const [title, setTitle] = useState(video.title)
  const [duration, setDuration] = useState(formatDuration(video.durationSeconds))
  const [saving, setSaving] = useState(false)

  const save = async () => {
    const durationSeconds = parseDurationInput(duration)
    if (!Number.isInteger(durationSeconds) || durationSeconds <= 0) {
      toast.error('Enter the length as m:ss, h:mm:ss or seconds')
      return
    }
    setSaving(true)
    const ok = await onUpdate({ title, durationSeconds })
    setSaving(false)
    if (ok) setEditing(false)
  }

  return (
    <li className={`flex items-center gap-3 p-2 text-sm ${video.isHidden ? 'opacity-50' : ''} ${onAir ? 'bg-primary/5' : ''}`}>
      <span className="w-6 text-right font-mono text-xs text-muted-foreground">{index + 1}</span>
      <img src={`https://i.ytimg.com/vi/${video.youtubeId}/default.jpg`} alt="" className="h-10 w-[72px] shrink-0 rounded object-cover" />
      {editing ? (
        <div className="flex min-w-0 flex-1 flex-col gap-1 sm:flex-row">
          <Input value={title} onChange={(e) => setTitle(e.target.value)} className="h-8" aria-label="Video title" />
          <Input value={duration} onChange={(e) => setDuration(e.target.value)} className="h-8 w-28 font-mono text-xs" aria-label="Video length" />
        </div>
      ) : (
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-2 truncate font-medium">
            <span className="truncate">{video.title}</span>
            {onAir && <Badge variant="destructive" className="shrink-0 gap-1 px-1.5 py-0 text-[10px]"><Radio className="w-3 h-3" /> On air</Badge>}
            {video.isHidden && <Badge variant="outline" className="shrink-0 px-1.5 py-0 text-[10px]">Hidden</Badge>}
          </p>
          <a
            href={`https://www.youtube.com/watch?v=${video.youtubeId}`}
            target="_blank"
            rel="noreferrer"
            className="font-mono text-xs text-muted-foreground hover:text-primary"
          >
            {video.youtubeId}
          </a>
        </div>
      )}
      {!editing && <span className="font-mono text-xs text-muted-foreground tabular-nums">{formatDuration(video.durationSeconds)}</span>}
      <div className="flex items-center">
        {editing ? (
          <>
            <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => setEditing(false)} disabled={saving} aria-label="Cancel">
              <X className="w-4 h-4" />
            </Button>
            <Button size="icon" variant="ghost" className="h-8 w-8" onClick={save} disabled={saving} aria-label="Save">
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
            </Button>
          </>
        ) : (
          <>
            <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => onMove(-1)} disabled={index === 0} aria-label="Move up">
              <ChevronUp className="w-4 h-4" />
            </Button>
            <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => onMove(1)} disabled={index === count - 1} aria-label="Move down">
              <ChevronDown className="w-4 h-4" />
            </Button>
            <Button
              size="icon"
              variant="ghost"
              className="h-8 w-8"
              onClick={() => onUpdate({ isHidden: !video.isHidden })}
              aria-label={video.isHidden ? 'Show on TV' : 'Pull from TV'}
              title={video.isHidden ? 'Show on TV' : 'Pull from TV (hides it within ~5 minutes)'}
            >
              {video.isHidden ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </Button>
            <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => setEditing(true)} aria-label="Edit video">
              <Pencil className="w-4 h-4" />
            </Button>
            <Button size="icon" variant="ghost" className="h-8 w-8 text-destructive hover:text-destructive" onClick={onRemove} aria-label="Remove video">
              <Trash2 className="w-4 h-4" />
            </Button>
          </>
        )}
      </div>
    </li>
  )
}
