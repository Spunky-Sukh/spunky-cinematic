import { useSyncExternalStore } from 'react'

export type Effect = 'spotlight' | 'neon' | 'light' | 'sparks' | 'sand' | 'rain' | 'waves'

export interface Theme {
  id: string
  name: string
  group: 'Classic' | 'Movie-inspired'
  tagline: string
  effect: Effect
  swatch: [string, string, string]
}

// Palettes and moods inspired by films; no official logos, artwork or fonts are used.
export const THEMES: Theme[] = [
  { id: 'noir', name: 'Noir', group: 'Classic', tagline: 'Red carpet premiere', effect: 'spotlight', swatch: ['#07070b', '#e63946', '#fbbf24'] },
  { id: 'neon', name: 'Neon', group: 'Classic', tagline: 'Synthwave midnight', effect: 'neon', swatch: ['#05010f', '#ff2bd6', '#22d3ee'] },
  { id: 'studio', name: 'Studio Light', group: 'Classic', tagline: 'Bright & clean', effect: 'light', swatch: ['#f6f3ee', '#c2410c', '#1d4ed8'] },
  { id: 'doomsday', name: 'Doomsday', group: 'Movie-inspired', tagline: 'Heroes vs. the iron mask', effect: 'sparks', swatch: ['#050806', '#39ff88', '#a3b1a8'] },
  { id: 'arrakis', name: 'Arrakis', group: 'Movie-inspired', tagline: 'The spice must flow', effect: 'sand', swatch: ['#1a0f07', '#f28c28', '#5fb3d9'] },
  { id: 'gotham', name: 'Gotham', group: 'Movie-inspired', tagline: 'A signal in the rain', effect: 'rain', swatch: ['#050507', '#f5c518', '#5b6b8c'] },
  { id: 'odyssey', name: 'Odyssey', group: 'Movie-inspired', tagline: 'The long voyage home', effect: 'waves', swatch: ['#04121f', '#c9a227', '#2bb3c0'] },
]

const KEY = 'cinematic:theme'
const listeners = new Set<() => void>()
let currentId = (() => {
  const saved = localStorage.getItem(KEY)
  return THEMES.some((t) => t.id === saved) ? saved! : 'noir'
})()
document.documentElement.dataset.theme = currentId

export function setTheme(id: string) {
  if (!THEMES.some((t) => t.id === id)) return
  currentId = id
  localStorage.setItem(KEY, id)
  document.documentElement.dataset.theme = id
  const meta = document.querySelector('meta[name="theme-color"]')
  meta?.setAttribute('content', THEMES.find((t) => t.id === id)!.swatch[0])
  listeners.forEach((l) => l())
}

export function useTheme(): Theme {
  const id = useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => currentId,
  )
  return THEMES.find((t) => t.id === id)!
}
