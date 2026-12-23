import { motion } from 'motion/react'
import type { Cell } from '../game/engine'

/** Splits cells into words so line-wrapping only happens at spaces. */
function words(cells: Cell[]): { c: Cell; i: number }[][] {
  const out: { c: Cell; i: number }[][] = [[]]
  cells.forEach((c, i) => {
    if (c.kind === 'space') out.push([])
    else out[out.length - 1].push({ c, i })
  })
  return out.filter((w) => w.length)
}

export function WordMask({ cells, size = 'lg' }: { cells: Cell[]; size?: 'lg' | 'sm' }) {
  const ws = words(cells)
  const longest = Math.max(1, ...ws.map((w) => w.length))
  const big = size === 'lg'
  // Shrink slots for long words so a word always fits one line.
  const slot = big ? `min(3.2rem, ${Math.floor(88 / longest)}vw)` : `min(1.25rem, ${Math.floor(60 / longest)}vw)`
  return (
    <div className={`flex flex-wrap justify-center ${big ? 'gap-x-6 gap-y-4' : 'gap-x-2 gap-y-1'}`}>
      {ws.map((w, wi) => (
        <div key={wi} className={`flex ${big ? 'gap-1.5' : 'gap-0.5'}`}>
          {w.map(({ c, i }) => {
            const shown = c.c !== null
            return (
              <div
                key={i}
                className="relative grid place-items-center"
                style={{ width: slot, height: `calc(${slot} * 1.25)`, perspective: 400 }}
              >
                {c.kind === 'letter' ? (
                  <>
                    <motion.span
                      key={shown ? 'on' : 'off'}
                      initial={shown ? { rotateX: -90, opacity: 0, y: -6 } : false}
                      animate={{ rotateX: 0, opacity: 1, y: 0 }}
                      transition={{ type: 'spring', stiffness: 260, damping: 16, delay: (i % 6) * 0.03 }}
                      className={`font-display leading-none font-extrabold ${c.missed ? 'text-bad' : 'text-fg'}`}
                      style={{ fontSize: `calc(${slot} * 0.82)` }}
                    >
                      {c.c ?? ''}
                    </motion.span>
                    <span
                      className={`absolute bottom-0 left-0 h-[3px] w-full rounded-full transition-colors duration-500 ${
                        shown ? (c.missed ? 'bg-bad/60' : 'bg-accent') : 'bg-fg/35'
                      }`}
                      style={shown && !c.missed ? { boxShadow: '0 0 12px var(--accent)' } : undefined}
                    />
                  </>
                ) : (
                  <span className="font-display font-extrabold text-muted" style={{ fontSize: `calc(${slot} * 0.82)` }}>
                    {c.c}
                  </span>
                )}
              </div>
            )
          })}
        </div>
      ))}
    </div>
  )
}
