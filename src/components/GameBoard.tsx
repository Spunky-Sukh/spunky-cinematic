import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { lettersLocked, MAX_WRONG, type BoardView } from '../game/engine'
import { celebrate } from '../lib/confetti'
import { play } from '../lib/sound'
import { CinematicTitle } from './CinematicTitle'
import { GoldenGuessModal, Tickets } from './GoldenGuess'
import { Keyboard } from './Keyboard'
import { WordMask } from './WordMask'

interface Props {
  view: BoardView
  onLetter: (l: string) => void
  onFull: (text: string) => void
  onSurrender: () => void
  /** Optional line above the title, e.g. "Guess Aisha's movie". */
  caption?: string
}

/** Plays sounds / confetti when the board changes, whatever the source (local or network). */
function useBoardFeedback(view: BoardView) {
  const prev = useRef(view)
  useEffect(() => {
    const p = prev.current
    prev.current = view
    if (p === view) return
    if (view.status !== p.status) {
      if (view.status === 'won') {
        play('win')
        celebrate()
      } else if (view.status !== 'playing') play('lose')
      return
    }
    if (view.wrong.length > p.wrong.length) play('miss')
    else if (view.guessed.length > p.guessed.length) play('hit')
    else if (view.goldenLeft < p.goldenLeft) play('miss')
  }, [view])
}

export function GameBoard({ view, onLetter, onFull, onSurrender, caption }: Props) {
  const [goldenOpen, setGoldenOpen] = useState(false)
  const [confirmSurrender, setConfirmSurrender] = useState(false)
  const playing = view.status === 'playing'
  const locked = lettersLocked(view)
  useBoardFeedback(view)

  const showGolden = goldenOpen && playing

  // Physical keyboard support.
  useEffect(() => {
    if (!playing || showGolden) return
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const t = e.target as HTMLElement
      if (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA') return
      if (/^[a-z]$/i.test(e.key) && !locked) onLetter(e.key.toUpperCase())
      else if (e.key === 'Enter' && view.goldenLeft > 0) setGoldenOpen(true)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [playing, showGolden, locked, onLetter, view.goldenLeft])

  return (
    <div className="flex w-full flex-col items-center gap-6 sm:gap-8">
      <div className="flex w-full flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {caption && <span className="chip">{caption}</span>}
          {view.hint && (
            <span className="chip bg-accent-2/15 text-accent-2">
              <span aria-hidden>💡</span> {view.hint}
            </span>
          )}
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs font-semibold text-muted">
            {MAX_WRONG - view.wrong.length} chances
          </span>
          <Tickets left={view.goldenLeft} />
        </div>
      </div>

      <CinematicTitle wrong={view.wrong} />

      <div className="w-full py-2">
        <WordMask cells={view.cells} />
      </div>

      <AnimatePresence mode="wait">
        {playing ? (
          <motion.div
            key="controls"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="flex w-full flex-col items-center gap-5"
          >
            {locked ? (
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="glass rounded-2xl px-5 py-4 text-center"
              >
                <p className="font-display text-2xl tracking-wide text-bad">CINEMATIC is cut!</p>
                <p className="text-sm text-muted">No more letters. Use a golden ticket or surrender.</p>
              </motion.div>
            ) : (
              <Keyboard guessed={view.guessed} wrong={view.wrong} disabled={false} onKey={onLetter} />
            )}
            <div className="flex flex-wrap justify-center gap-3">
              <motion.button
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.96 }}
                className="btn text-black"
                style={{
                  background: 'linear-gradient(120deg, var(--gold), color-mix(in oklab, var(--gold) 60%, white))',
                  boxShadow: '0 10px 30px -10px var(--gold)',
                }}
                disabled={view.goldenLeft <= 0}
                onClick={() => {
                  play('golden')
                  setGoldenOpen(true)
                }}
              >
                ✨ Golden Guess
                <span className="rounded-md bg-black/15 px-1.5 text-xs">{view.goldenLeft}</span>
              </motion.button>
              {confirmSurrender ? (
                <div className="flex gap-2">
                  <button className="btn bg-bad text-white" onClick={onSurrender}>
                    Yes, give up
                  </button>
                  <button className="btn btn-ghost" onClick={() => setConfirmSurrender(false)}>
                    Keep going
                  </button>
                </div>
              ) : (
                <button className="btn btn-ghost" onClick={() => setConfirmSurrender(true)}>
                  🏳️ Surrender
                </button>
              )}
            </div>
            <p className="hidden text-xs text-muted sm:block">Tip: type letters on your keyboard · press Enter for a Golden Guess</p>
          </motion.div>
        ) : (
          <motion.div
            key="done"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: 'spring', stiffness: 220, damping: 16 }}
            className="text-center"
          >
            {view.status === 'won' ? (
              <p className="font-display text-gradient text-5xl tracking-wide sm:text-6xl">You got it! 🎉</p>
            ) : (
              <p className="font-display text-5xl tracking-wide text-bad sm:text-6xl">
                {view.status === 'surrendered' ? 'You surrendered' : 'Cut! Out of chances'}
              </p>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <GoldenGuessModal
        open={showGolden}
        onClose={() => setGoldenOpen(false)}
        left={view.goldenLeft}
        previous={view.goldenWrong}
        onSubmit={onFull}
      />
    </div>
  )
}
