import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { setMuted, useMuted } from '../lib/sound'
import { setTheme, THEMES, useTheme } from '../themes/themes'
import { Logo, LogoMark } from './Logo'
import { Modal } from './Modal'

export const CREDIT_NAME = 'spunkysukh'
export const CREDIT_URL = 'https://spunky-sukh.in'

export function CreditLink({ className = '' }: { className?: string }) {
  return (
    <a
      href={CREDIT_URL}
      target="_blank"
      rel="noopener noreferrer"
      className={`group relative inline-block font-bold text-fg ${className}`}
    >
      {CREDIT_NAME}
      <span className="absolute -bottom-0.5 left-0 h-0.5 w-full origin-left scale-x-0 rounded-full bg-gradient-to-r from-accent to-accent-2 transition-transform duration-300 group-hover:scale-x-100" />
    </a>
  )
}

function ThemePicker() {
  const theme = useTheme()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false)
    window.addEventListener('mousedown', close)
    return () => window.removeEventListener('mousedown', close)
  }, [open])

  const groups = ['Classic', 'Movie-inspired'] as const
  return (
    <div className="relative" ref={ref}>
      <button className="btn btn-ghost px-3 py-2 text-sm" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label="Change theme">
        <span className="flex -space-x-1.5">
          {theme.swatch.map((c, i) => (
            <span key={i} className="h-4 w-4 rounded-full ring-2 ring-bg" style={{ background: c }} />
          ))}
        </span>
        <span className="hidden sm:inline">{theme.name}</span>
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.96 }}
            transition={{ duration: 0.16 }}
            className="glass-strong absolute right-0 z-40 mt-2 w-72 origin-top-right rounded-2xl p-3 shadow-2xl"
          >
            {groups.map((g) => (
              <div key={g} className="mb-2 last:mb-0">
                <p className="px-2 pb-1 text-[11px] font-bold tracking-widest text-muted uppercase">{g}</p>
                {THEMES.filter((t) => t.group === g).map((t) => (
                  <button
                    key={t.id}
                    onClick={() => {
                      setTheme(t.id)
                      setOpen(false)
                    }}
                    className={`flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition hover:bg-fg/10 ${
                      t.id === theme.id ? 'bg-fg/10 ring-1 ring-accent/60' : ''
                    }`}
                  >
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg" style={{ background: t.swatch[0] }}>
                      <span className="h-4 w-4 rounded-full" style={{ background: `linear-gradient(135deg, ${t.swatch[1]}, ${t.swatch[2]})` }} />
                    </span>
                    <span>
                      <span className="block text-sm font-semibold">{t.name}</span>
                      <span className="block text-xs text-muted">{t.tagline}</span>
                    </span>
                  </button>
                ))}
              </div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export function Header() {
  const muted = useMuted()
  const [about, setAbout] = useState(false)
  return (
    <header className="sticky top-0 z-30 border-b border-fg/5 bg-bg/40 backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
        <Link to="/" className="transition hover:opacity-80" aria-label="Cinematic home">
          <Logo size={34} />
        </Link>
        <div className="flex items-center gap-2">
          <ThemePicker />
          <button className="btn btn-ghost px-3 py-2" onClick={() => setMuted(!muted)} aria-label={muted ? 'Unmute' : 'Mute'}>
            {muted ? '🔇' : '🔊'}
          </button>
          <button className="btn btn-ghost px-3 py-2" onClick={() => setAbout(true)} aria-label="About and credits">
            ⓘ
          </button>
        </div>
      </div>
      <Modal open={about} onClose={() => setAbout(false)} label="About Cinematic">
        <div className="space-y-4 text-center">
          <div className="flex justify-center">
            <LogoMark size={72} animate />
          </div>
          <h2 className="font-display text-gradient text-4xl tracking-widest">CINEMATIC</h2>
          <p className="text-sm text-muted">
            Guess the movie letter by letter. Every wrong letter cuts one letter of CINEMATIC (9 chances), and you get 3
            golden tickets to guess the whole title.
          </p>
          <div className="glass rounded-2xl p-4">
            <p className="text-xs tracking-widest text-muted uppercase">Designed & developed by</p>
            <p className="mt-1 text-2xl">
              <CreditLink />
            </p>
            <a href={CREDIT_URL} target="_blank" rel="noopener noreferrer" className="text-sm text-accent hover:underline">
              spunky-sukh.in ↗
            </a>
          </div>
          <p className="text-[11px] text-muted">
            Movie themes are fan-made colour moods. No official logos or artwork are used.
          </p>
          <button className="btn btn-primary w-full" onClick={() => setAbout(false)}>
            Roll credits
          </button>
        </div>
      </Modal>
    </header>
  )
}

export function Footer() {
  // Room pages have a floating emoji bar at the bottom: keep the credit clear of it.
  const inRoom = useLocation().pathname.startsWith('/room/')
  return (
    <footer className={`mt-auto px-4 pt-6 text-center text-sm text-muted ${inRoom ? 'pb-24' : 'pb-6'}`}>
      Crafted with <span aria-label="clapper">🎬</span> by <CreditLink /> ·{' '}
      <a href={CREDIT_URL} target="_blank" rel="noopener noreferrer" className="hover:text-fg">
        spunky-sukh.in
      </a>
    </footer>
  )
}

export function Toast({ notice }: { notice: { id: number; text: string } | null }) {
  const [dismissed, setDismissed] = useState(0)
  useEffect(() => {
    if (!notice) return
    const t = setTimeout(() => setDismissed(notice.id), 3200)
    return () => clearTimeout(t)
  }, [notice])
  const shown = notice && notice.id !== dismissed ? notice : null
  return (
    <div className="pointer-events-none fixed inset-x-0 top-20 z-50 flex justify-center px-4">
      <AnimatePresence>
        {shown && (
          <motion.div
            key={shown.id}
            initial={{ opacity: 0, y: -20, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10 }}
            className="glass-strong rounded-full px-5 py-2.5 text-sm font-semibold shadow-xl"
            role="status"
          >
            {shown.text}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
