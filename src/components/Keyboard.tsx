import { motion } from 'motion/react'

const ROWS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM']

export function Keyboard({
  guessed,
  wrong,
  disabled,
  onKey,
}: {
  guessed: string[]
  wrong: string[]
  disabled: boolean
  onKey: (l: string) => void
}) {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col items-center gap-1.5 sm:gap-2" role="group" aria-label="Letter keyboard">
      {ROWS.map((row) => (
        <div key={row} className="flex w-full justify-center gap-1 sm:gap-1.5">
          {[...row].map((l) => {
            const used = guessed.includes(l)
            const miss = wrong.includes(l)
            const hit = used && !miss
            return (
              <motion.button
                key={l}
                type="button"
                whileHover={!used && !disabled ? { y: -3, scale: 1.06 } : undefined}
                whileTap={!used && !disabled ? { scale: 0.9 } : undefined}
                animate={hit ? { scale: [1, 1.18, 1] } : miss ? { x: [0, -4, 4, 0] } : {}}
                disabled={used || disabled}
                onClick={() => onKey(l)}
                aria-label={`Letter ${l}${hit ? ', correct' : miss ? ', wrong' : ''}`}
                className={`relative h-11 max-w-11 flex-1 rounded-lg text-sm font-bold transition-colors sm:h-13 sm:max-w-13 sm:rounded-xl sm:text-lg ${
                  hit
                    ? 'bg-good/25 text-good ring-1 ring-good/60'
                    : miss
                      ? 'bg-bad/15 text-bad/70 line-through ring-1 ring-bad/40'
                      : disabled
                        ? 'glass text-muted opacity-40'
                        : 'glass text-fg hover:bg-accent/20 hover:ring-1 hover:ring-accent/60'
                } disabled:cursor-not-allowed`}
              >
                {l}
              </motion.button>
            )
          })}
        </div>
      ))}
    </div>
  )
}
