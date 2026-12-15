/**
 * Tiny Web Audio synthesizer for the TV's mechanical sounds. Everything is
 * generated procedurally; no audio files are shipped.
 *
 * Browsers require a user gesture before audio can play, so the context is
 * created lazily and `unlock()` should be called from the first click/tap.
 */
let ctx: AudioContext | null = null

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null
  if (!ctx) {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctor) return null
    ctx = new Ctor()
  }
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

/** Resume the audio context from inside a user gesture. */
export function unlock(): void {
  getContext()
}

function noiseBuffer(ac: AudioContext, seconds: number): AudioBuffer {
  const length = Math.max(1, Math.floor(ac.sampleRate * seconds))
  const buffer = ac.createBuffer(1, length, ac.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1
  return buffer
}

/** A short, bright mechanical "clack" like a rotary channel selector. */
export function dialClick(): void {
  const ac = getContext()
  if (!ac) return
  const t = ac.currentTime

  // Body of the click: filtered noise burst.
  const src = ac.createBufferSource()
  src.buffer = noiseBuffer(ac, 0.06)
  const bp = ac.createBiquadFilter()
  bp.type = 'bandpass'
  bp.frequency.value = 2400
  bp.Q.value = 0.9
  const gain = ac.createGain()
  gain.gain.setValueAtTime(0.0001, t)
  gain.gain.exponentialRampToValueAtTime(0.9, t + 0.003)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.05)
  src.connect(bp).connect(gain).connect(ac.destination)
  src.start(t)
  src.stop(t + 0.07)

  // Low "thunk" of the mechanism seating.
  const osc = ac.createOscillator()
  osc.type = 'triangle'
  osc.frequency.setValueAtTime(180, t)
  osc.frequency.exponentialRampToValueAtTime(60, t + 0.06)
  const og = ac.createGain()
  og.gain.setValueAtTime(0.0001, t)
  og.gain.exponentialRampToValueAtTime(0.5, t + 0.004)
  og.gain.exponentialRampToValueAtTime(0.0001, t + 0.08)
  osc.connect(og).connect(ac.destination)
  osc.start(t)
  osc.stop(t + 0.09)
}

/** Softer click for the volume knob and power button. */
export function softClick(): void {
  const ac = getContext()
  if (!ac) return
  const t = ac.currentTime
  const src = ac.createBufferSource()
  src.buffer = noiseBuffer(ac, 0.03)
  const lp = ac.createBiquadFilter()
  lp.type = 'lowpass'
  lp.frequency.value = 1800
  const gain = ac.createGain()
  gain.gain.setValueAtTime(0.0001, t)
  gain.gain.exponentialRampToValueAtTime(0.35, t + 0.002)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.03)
  src.connect(lp).connect(gain).connect(ac.destination)
  src.start(t)
  src.stop(t + 0.04)
}

/** Broadband hiss, like a CRT between channels. Default 300 ms. */
export function staticBurst(durationMs = 300, level = 0.18): void {
  const ac = getContext()
  if (!ac) return
  const t = ac.currentTime
  const seconds = durationMs / 1000
  const src = ac.createBufferSource()
  src.buffer = noiseBuffer(ac, seconds)
  const hp = ac.createBiquadFilter()
  hp.type = 'highpass'
  hp.frequency.value = 400
  const lp = ac.createBiquadFilter()
  lp.type = 'lowpass'
  lp.frequency.value = 6000
  const gain = ac.createGain()
  gain.gain.setValueAtTime(level, t)
  gain.gain.setValueAtTime(level, t + seconds * 0.8)
  gain.gain.linearRampToValueAtTime(0.0001, t + seconds)
  src.connect(hp).connect(lp).connect(gain).connect(ac.destination)
  src.start(t)
  src.stop(t + seconds + 0.01)
}

/** Power-on: a rising hum. Power-off: a falling whine. */
export function powerSound(on: boolean): void {
  const ac = getContext()
  if (!ac) return
  const t = ac.currentTime
  const osc = ac.createOscillator()
  osc.type = 'sine'
  const gain = ac.createGain()
  if (on) {
    osc.frequency.setValueAtTime(60, t)
    osc.frequency.exponentialRampToValueAtTime(15000, t + 0.5)
    gain.gain.setValueAtTime(0.0001, t)
    gain.gain.exponentialRampToValueAtTime(0.12, t + 0.1)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.6)
  } else {
    osc.frequency.setValueAtTime(12000, t)
    osc.frequency.exponentialRampToValueAtTime(40, t + 0.45)
    gain.gain.setValueAtTime(0.1, t)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.5)
  }
  osc.connect(gain).connect(ac.destination)
  osc.start(t)
  osc.stop(t + 0.65)
}
