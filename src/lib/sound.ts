import { useSyncExternalStore } from 'react'

/** Tiny Web Audio synth – no audio files needed. */

export type Sfx = 'hit' | 'miss' | 'win' | 'lose' | 'click' | 'golden' | 'pop' | 'tick'

const MUTE_KEY = 'cinematic:muted'
let muted = localStorage.getItem(MUTE_KEY) === '1'
const listeners = new Set<() => void>()
let ctx: AudioContext | null = null

function audio(): AudioContext | null {
  if (muted) return null
  try {
    ctx ??= new AudioContext()
    if (ctx.state === 'suspended') void ctx.resume()
    return ctx
  } catch {
    return null
  }
}

function tone(freq: number, start: number, dur: number, type: OscillatorType = 'sine', gain = 0.12, slideTo?: number) {
  const a = audio()
  if (!a) return
  const t0 = a.currentTime + start
  const osc = a.createOscillator()
  const g = a.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, t0)
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur)
  g.gain.setValueAtTime(0.0001, t0)
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.015)
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
  osc.connect(g).connect(a.destination)
  osc.start(t0)
  osc.stop(t0 + dur + 0.05)
}

export function play(s: Sfx) {
  if (muted) return
  switch (s) {
    case 'click':
      tone(660, 0, 0.06, 'triangle', 0.05)
      break
    case 'tick':
      tone(1200, 0, 0.04, 'square', 0.03)
      break
    case 'pop':
      tone(500, 0, 0.12, 'sine', 0.08, 900)
      break
    case 'hit':
      tone(660, 0, 0.1, 'triangle', 0.1)
      tone(990, 0.07, 0.14, 'triangle', 0.1)
      break
    case 'miss':
      tone(180, 0, 0.25, 'sawtooth', 0.08, 90)
      break
    case 'golden':
      tone(880, 0, 0.12, 'sine', 0.1)
      tone(1320, 0.08, 0.2, 'sine', 0.08)
      break
    case 'win':
      ;[523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.11, 0.3, 'triangle', 0.11))
      tone(1568, 0.45, 0.5, 'sine', 0.06)
      break
    case 'lose':
      ;[392, 330, 262].forEach((f, i) => tone(f, i * 0.18, 0.35, 'sawtooth', 0.06))
      break
  }
}

export function setMuted(m: boolean) {
  muted = m
  localStorage.setItem(MUTE_KEY, m ? '1' : '0')
  listeners.forEach((l) => l())
  if (!m) play('click')
}

export function useMuted() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => muted,
  )
}
