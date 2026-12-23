import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { play } from '../lib/sound'
import { EMOJIS, type PublicPlayer, type Reaction } from '../net/protocol'

type Live = Reaction & { at: number }

/** Floating emoji reactions + the picker bar. */
export function EmojiBar({ reactions, players, onSend }: { reactions: Live[]; players: PublicPlayer[]; onSend: (e: string) => void }) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!reactions.length) return
    play('pop')
    const t = setInterval(() => setNow(Date.now()), 500)
    return () => clearInterval(t)
  }, [reactions])

  const live = reactions.filter((r) => now - r.at < 3200)
  const nameOf = (id: string) => players.find((p) => p.id === id)?.name ?? '?'

  return (
    <>
      <div className="pointer-events-none fixed inset-x-0 bottom-16 z-40 h-0">
        <AnimatePresence>
          {live.map((r) => {
            const lane = (parseInt(r.id.slice(-3), 10) % 70) + 15
            return (
              <motion.div
                key={r.id}
                className="absolute bottom-0 flex flex-col items-center"
                style={{ left: `${lane}%` }}
                initial={{ y: 0, opacity: 0, scale: 0.4 }}
                animate={{ y: -320, opacity: [0, 1, 1, 0], scale: [0.4, 1.4, 1.1, 1], x: [0, 14, -10, 6] }}
                exit={{ opacity: 0 }}
                transition={{ duration: 3, ease: 'easeOut' }}
              >
                <span className="text-5xl drop-shadow-lg">{r.e}</span>
                <span className="glass-strong mt-1 rounded-full px-2 py-0.5 text-[10px] font-bold">{nameOf(r.from)}</span>
              </motion.div>
            )
          })}
        </AnimatePresence>
      </div>
      <div className="fixed bottom-3 left-1/2 z-40 -translate-x-1/2">
        <div className="glass-strong flex gap-1 rounded-full p-1.5 shadow-2xl">
          {EMOJIS.map((e) => (
            <motion.button
              key={e}
              whileHover={{ scale: 1.3, y: -4 }}
              whileTap={{ scale: 0.8 }}
              onClick={() => onSend(e)}
              className="grid h-10 w-10 place-items-center rounded-full text-2xl hover:bg-fg/10"
              aria-label={`React ${e}`}
            >
              {e}
            </motion.button>
          ))}
        </div>
      </div>
    </>
  )
}
