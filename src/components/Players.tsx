import { AnimatePresence, motion } from 'motion/react'
import type { Progress } from '../game/engine'
import type { PublicPlayer } from '../net/protocol'

const COLORS = ['#f43f5e', '#f59e0b', '#22c55e', '#06b6d4', '#8b5cf6', '#ec4899', '#84cc16', '#3b82f6']

export function Avatar({ p, size = 36 }: { p: Pick<PublicPlayer, 'name' | 'color' | 'connected'>; size?: number }) {
  const c = COLORS[p.color % COLORS.length]
  return (
    <span
      className={`relative grid shrink-0 place-items-center rounded-full font-bold text-white ${p.connected ? '' : 'opacity-40 grayscale'}`}
      style={{ width: size, height: size, fontSize: size * 0.42, background: `linear-gradient(135deg, ${c}, color-mix(in oklab, ${c} 55%, black))` }}
      aria-hidden
    >
      {p.name.slice(0, 1).toUpperCase()}
    </span>
  )
}

export function ProgressBar({ p }: { p: Progress }) {
  const pct = p.total ? (p.revealed / p.total) * 100 : 0
  const color = p.status === 'won' ? 'var(--good)' : p.status === 'playing' ? 'var(--accent)' : 'var(--bad)'
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-fg/10">
      <motion.div className="h-full rounded-full" style={{ background: color }} animate={{ width: `${pct}%` }} transition={{ type: 'spring', stiffness: 120, damping: 20 }} />
    </div>
  )
}

export function StatusLabel({ p }: { p: Progress | undefined }) {
  if (!p) return null
  switch (p.status) {
    case 'won':
      return <span className="text-good">Solved ✓</span>
    case 'lost':
      return <span className="text-bad">Out</span>
    case 'surrendered':
      return <span className="text-bad">Gave up</span>
    default:
      return (
        <span className="text-muted">
          {p.revealed}/{p.total} · ✗{p.wrong} · 🎟{p.goldenLeft}
        </span>
      )
  }
}

export interface PlayerRowAction {
  label: string
  onClick: () => void
  primary?: boolean
}

export function PlayerList({
  players,
  myId,
  adminId,
  giverId,
  nextGiverId,
  progress,
  actions,
  title = 'Players',
  max,
}: {
  players: PublicPlayer[]
  myId: string
  adminId: string
  giverId?: string | null
  nextGiverId?: string | null
  progress?: Record<string, Progress>
  actions?: (p: PublicPlayer) => PlayerRowAction[]
  title?: string
  max?: number
}) {
  const sorted = [...players].sort((a, b) => b.score - a.score)
  return (
    <div className="glass rounded-3xl p-4">
      <div className="mb-3 flex items-center justify-between px-1">
        <h3 className="text-sm font-bold tracking-widest text-muted uppercase">{title}</h3>
        {max && (
          <span className="chip">
            {players.length}/{max}
          </span>
        )}
      </div>
      <ul className="space-y-2">
        <AnimatePresence initial={false}>
          {sorted.map((p, rank) => {
            const prog = progress?.[p.id]
            const acts = actions?.(p) ?? []
            return (
              <motion.li
                key={p.id}
                layout
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className={`rounded-2xl px-3 py-2.5 ${p.id === myId ? 'bg-accent/10 ring-1 ring-accent/30' : 'bg-fg/[0.04]'}`}
              >
                <div className="flex items-center gap-3">
                  <span className="w-4 text-center text-xs font-bold text-muted">{rank + 1}</span>
                  <Avatar p={p} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate font-semibold">{p.name}</span>
                      {p.id === myId && <span className="text-[10px] text-muted">(you)</span>}
                      {p.id === adminId && <span title="Admin">👑</span>}
                      {p.id === giverId && <span title="Giving the movie">🎬</span>}
                      {p.id === nextGiverId && <span title="Gives the next movie">⏭️</span>}
                      {p.handRaised && (
                        <motion.span animate={{ rotate: [0, 18, -8, 18, 0] }} transition={{ repeat: Infinity, duration: 1.4 }} title="Wants to give a movie">
                          ✋
                        </motion.span>
                      )}
                      {!p.connected && <span className="text-[10px] text-bad">offline</span>}
                    </div>
                    {prog && <div className="text-xs"><StatusLabel p={prog} /></div>}
                  </div>
                  <motion.span key={p.score} initial={{ scale: 1.6, color: 'var(--gold)' }} animate={{ scale: 1, color: 'var(--text)' }} className="font-display text-2xl tabular-nums">
                    {p.score}
                  </motion.span>
                </div>
                {prog && (
                  <div className="mt-2 pl-7">
                    <ProgressBar p={prog} />
                  </div>
                )}
                {acts.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5 pl-7">
                    {acts.map((a) => (
                      <button
                        key={a.label}
                        onClick={a.onClick}
                        className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${a.primary ? 'bg-accent text-[var(--on-accent,#fff)]' : 'bg-fg/10 hover:bg-fg/20'}`}
                      >
                        {a.label}
                      </button>
                    ))}
                  </div>
                )}
              </motion.li>
            )
          })}
        </AnimatePresence>
      </ul>
    </div>
  )
}
