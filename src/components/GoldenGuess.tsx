import { AnimatePresence, motion, useAnimation } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { MAX_GOLDEN } from '../game/engine'
import { Modal } from './Modal'

export function Ticket({ burnt }: { burnt?: boolean }) {
  return (
    <svg viewBox="0 0 48 30" className="h-7 w-11" aria-hidden="true">
      <path
        d="M4 2h40a2 2 0 0 1 2 2v7a4 4 0 0 0 0 8v7a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-7a4 4 0 0 0 0-8V4a2 2 0 0 1 2-2z"
        fill={burnt ? 'color-mix(in oklab, var(--muted) 25%, transparent)' : 'var(--gold)'}
        stroke={burnt ? 'var(--muted)' : 'color-mix(in oklab, var(--gold) 60%, black)'}
        strokeWidth="1.5"
        strokeDasharray={burnt ? '3 3' : undefined}
      />
      {!burnt && <path d="M24 9l1.8 3.8 4.2.5-3.1 2.8.8 4.1L24 18.2l-3.7 2 .8-4.1-3.1-2.8 4.2-.5z" fill="color-mix(in oklab, var(--gold) 45%, black)" />}
    </svg>
  )
}

export function Tickets({ left }: { left: number }) {
  return (
    <div className="flex items-center gap-1" aria-label={`${left} golden chances left`}>
      {Array.from({ length: MAX_GOLDEN }, (_, i) => {
        const alive = i < left
        return (
          <div key={i} className="relative">
            <Ticket burnt />
            <AnimatePresence>
              {alive && (
                <motion.div
                  className="absolute inset-0"
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  exit={{ scale: 1.6, rotate: 25, opacity: 0, filter: 'brightness(3) blur(4px)' }}
                  transition={{ duration: 0.5 }}
                  style={{ filter: 'drop-shadow(0 0 8px color-mix(in oklab, var(--gold) 60%, transparent))' }}
                >
                  <Ticket />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )
      })}
    </div>
  )
}

export function GoldenGuessModal({
  open,
  onClose,
  left,
  previous,
  onSubmit,
}: {
  open: boolean
  onClose: () => void
  left: number
  previous: string[]
  onSubmit: (text: string) => void
}) {
  const [text, setText] = useState('')
  const controls = useAnimation()
  const prevLeft = useRef(left)
  const inputRef = useRef<HTMLInputElement>(null)

  // A golden chance was used up while the modal was open: shake it.
  useEffect(() => {
    if (left < prevLeft.current && open) {
      void controls.start({ x: [0, -14, 12, -8, 6, 0], transition: { duration: 0.45 } })
      setText('')
    }
    prevLeft.current = left
  }, [left, open, controls])

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 60)
  }, [open])

  return (
    <Modal open={open} onClose={onClose} label="Golden guess">
      <motion.form
        animate={controls}
        onSubmit={(e) => {
          e.preventDefault()
          if (text.trim()) onSubmit(text)
        }}
        className="space-y-5"
      >
        <div className="text-center">
          <div className="mb-2 flex justify-center">
            <Tickets left={left} />
          </div>
          <h2 className="font-display text-3xl tracking-wide text-gold">Golden Guess</h2>
          <p className="mt-1 text-sm text-muted">
            Type the whole movie name. A wrong answer burns one golden ticket ({left} left).
          </p>
        </div>
        <input
          ref={inputRef}
          className="input text-center text-lg font-semibold tracking-wide uppercase"
          placeholder="Movie name…"
          value={text}
          maxLength={60}
          onChange={(e) => setText(e.target.value)}
          aria-label="Full movie name"
        />
        {previous.length > 0 && (
          <div className="flex flex-wrap justify-center gap-1.5">
            {previous.map((p, i) => (
              <span key={i} className="chip text-bad line-through">
                {p}
              </span>
            ))}
          </div>
        )}
        <div className="flex gap-3">
          <button type="button" className="btn btn-ghost flex-1" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary flex-1" disabled={!text.trim() || left <= 0}>
            Lock it in
          </button>
        </div>
      </motion.form>
    </Modal>
  )
}
