import { AnimatePresence, motion } from 'motion/react'
import { useState } from 'react'
import { GameBoard } from '../components/GameBoard'
import { MovieInput } from '../components/MovieInput'
import { Avatar } from '../components/Players'
import { WordMask } from '../components/WordMask'
import { createBoard, guessFull, guessLetter, isFinished, surrender, toView, type Board } from '../game/engine'
import { SOLVE_POINTS } from '../game/scoring'
import { cleanName, loadName, saveName } from '../lib/code'
import { play } from '../lib/sound'

type Step = 'setup' | 'give' | 'handoff' | 'play'

const page = {
  initial: { opacity: 0, y: 24, filter: 'blur(6px)' },
  animate: { opacity: 1, y: 0, filter: 'blur(0px)' },
  exit: { opacity: 0, y: -24, filter: 'blur(6px)' },
}

export function LocalGame() {
  const [names, setNames] = useState<[string, string]>(() => [loadName() || '', ''])
  const [scores, setScores] = useState<[number, number]>([0, 0])
  const [giver, setGiver] = useState<0 | 1>(0)
  const [step, setStep] = useState<Step>('setup')
  const [board, setBoard] = useState<Board | null>(null)
  const [round, setRound] = useState(1)

  const guesser = (1 - giver) as 0 | 1
  const label = (i: 0 | 1) => names[i] || `Player ${i + 1}`

  const update = (next: Board) => {
    if (!board) return
    if (next.status === 'won' && board.status !== 'won') {
      setScores((s) => {
        const c: [number, number] = [...s]
        c[guesser] += SOLVE_POINTS
        return c
      })
    }
    setBoard(next)
  }

  const nextRound = () => {
    setGiver(guesser)
    setBoard(null)
    setRound((r) => r + 1)
    setStep('give')
  }

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 pb-16">
      {step !== 'setup' && (
        <div className="mb-8 flex items-center justify-center gap-3 sm:gap-6">
          {([0, 1] as const).map((i) => (
            <div key={i} className={`glass flex items-center gap-3 rounded-2xl px-4 py-2 ${i === guesser && step === 'play' ? 'ring-2 ring-accent' : ''}`}>
              <Avatar p={{ name: label(i), color: i * 3, connected: true }} />
              <div>
                <p className="text-sm font-semibold">{label(i)}</p>
                <p className="text-xs text-muted">{i === giver ? '🎬 giving' : '🔍 guessing'}</p>
              </div>
              <motion.span key={scores[i]} initial={{ scale: 1.8 }} animate={{ scale: 1 }} className="ml-2 font-display text-3xl">
                {scores[i]}
              </motion.span>
            </div>
          ))}
        </div>
      )}

      <AnimatePresence mode="wait">
        {step === 'setup' && (
          <motion.form
            key="setup"
            {...page}
            className="glass mx-auto max-w-md space-y-5 rounded-3xl p-6 sm:p-8"
            onSubmit={(e) => {
              e.preventDefault()
              const n: [string, string] = [cleanName(names[0]), cleanName(names[1])]
              setNames(n)
              if (n[0]) saveName(n[0])
              play('click')
              setStep('give')
            }}
          >
            <div className="text-center">
              <div className="text-5xl">🛋️</div>
              <h2 className="mt-2 font-display text-4xl tracking-wide">Couch Duo</h2>
              <p className="text-sm text-muted">Two players, one screen. Take turns giving and guessing.</p>
            </div>
            {([0, 1] as const).map((i) => (
              <label key={i} className="block space-y-1.5">
                <span className="text-sm font-semibold">Player {i + 1}</span>
                <input
                  className="input"
                  maxLength={16}
                  placeholder={`Player ${i + 1}`}
                  value={names[i]}
                  onChange={(e) => setNames((n) => (i === 0 ? [e.target.value, n[1]] : [n[0], e.target.value]))}
                />
              </label>
            ))}
            <button className="btn btn-primary w-full text-lg">Roll camera 🎥</button>
          </motion.form>
        )}

        {step === 'give' && (
          <motion.div key={`give-${round}`} {...page}>
            <MovieInput
              title={`${label(giver)}, pick a movie`}
              subtitle={`Round ${round} · make sure ${label(guesser)} isn't peeking 👀`}
              onSubmit={(m, h) => {
                setBoard(createBoard(m, h))
                setStep('handoff')
              }}
            />
          </motion.div>
        )}

        {step === 'handoff' && (
          <motion.div key="handoff" {...page} className="glass mx-auto max-w-md rounded-3xl p-8 text-center">
            <motion.div animate={{ rotate: [0, -12, 12, 0] }} transition={{ repeat: Infinity, duration: 2 }} className="text-6xl">
              📱
            </motion.div>
            <h2 className="mt-4 font-display text-4xl tracking-wide">Pass the device</h2>
            <p className="mt-2 text-muted">
              Hand it over to <b className="text-fg">{label(guesser)}</b>. The movie is locked in.
            </p>
            <button
              className="btn btn-primary mt-6 w-full text-lg"
              onClick={() => {
                play('click')
                setStep('play')
              }}
            >
              I'm {label(guesser)}, let's go!
            </button>
          </motion.div>
        )}

        {step === 'play' && board && (
          <motion.div key={`play-${round}`} {...page} className="space-y-8">
            <GameBoard
              view={toView(board)}
              caption={`${label(guesser)} guessing · Round ${round}`}
              onLetter={(l) => update(guessLetter(board, l).board)}
              onFull={(t) => update(guessFull(board, t).board)}
              onSurrender={() => update(surrender(board))}
            />
            {isFinished(board) && (
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }} className="glass mx-auto max-w-lg space-y-4 rounded-3xl p-6 text-center">
                <p className="text-xs font-bold tracking-widest text-muted uppercase">The movie was</p>
                <WordMask cells={toView(board, true).cells} size="sm" />
                <p className="text-sm text-muted">
                  {board.status === 'won' ? `+${SOLVE_POINTS} points for ${label(guesser)}!` : 'No points this round.'}
                </p>
                <button className="btn btn-primary w-full" onClick={nextRound}>
                  Swap roles → {label(guesser)} gives next
                </button>
              </motion.div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
