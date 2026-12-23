import confetti from 'canvas-confetti'

function themeColors(): string[] {
  const s = getComputedStyle(document.documentElement)
  return ['--accent', '--accent-2', '--gold', '--good'].map((v) => s.getPropertyValue(v).trim()).filter(Boolean)
}

export function celebrate() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const colors = themeColors()
  const base = { colors, disableForReducedMotion: true, zIndex: 60 }
  confetti({ ...base, particleCount: 90, spread: 75, origin: { y: 0.65 } })
  setTimeout(() => confetti({ ...base, particleCount: 60, angle: 60, spread: 60, origin: { x: 0, y: 0.7 } }), 180)
  setTimeout(() => confetti({ ...base, particleCount: 60, angle: 120, spread: 60, origin: { x: 1, y: 0.7 } }), 300)
}
